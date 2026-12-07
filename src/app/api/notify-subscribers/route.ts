import { NextResponse } from "next/server";
import { SITE_NAME, SITE_URL } from "@/lib/site";

interface SubscriberPayload {
  email: string;
  lang?: "en" | "vi";
  unsubscribeToken: string;
}

interface NotifyRequestBody {
  postId: string;
  title: string;
  description: string;
  readingTime?: string;
  titleVi?: string;
  descriptionVi?: string;
  readingTimeVi?: string;
  subscribers: SubscriberPayload[];
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function verifyFirebaseIdToken(idToken: string): Promise<boolean> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey || !idToken) return false;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!res.ok) return false;
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.users) && data.users.length > 0;
}

function buildEmailHtml({
  title,
  description,
  readingTime,
  articleUrl,
  unsubscribeUrl,
  isVi,
}: {
  title: string;
  description: string;
  readingTime?: string;
  articleUrl: string;
  unsubscribeUrl: string;
  isVi: boolean;
}) {
  const ctaText = isVi ? "Đọc bài viết →" : "Read article →";
  const kicker = isVi ? "Bài viết mới" : "New article";
  const footerNote = isVi
    ? "Bạn nhận được email này vì đã đăng ký nhận thông báo bài viết mới."
    : "You received this email because you subscribed to new article notifications.";
  const unsubText = isVi ? "Hủy đăng ký" : "Unsubscribe";

  return `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#ddc6b6;color:#262223;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#f3e7dc;border:2px solid #262223;border-radius:4px;box-shadow:5px 5px 0 #262223;overflow:hidden;">
      <div style="padding:20px 28px;border-bottom:2px dashed rgba(38,34,35,0.22);display:flex;justify-content:space-between;align-items:center;">
        <span style="font-weight:700;font-size:14px;letter-spacing:0.04em;">${escapeHtml(SITE_NAME)}</span>
        <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;opacity:0.65;">${escapeHtml(kicker)}</span>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#262223;">${escapeHtml(title)}</h1>
        ${
          readingTime
            ? `<p style="margin:0 0 16px;font-size:12px;font-family:monospace;opacity:0.65;">${escapeHtml(readingTime)} read</p>`
            : ""
        }
        <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#262223;opacity:0.88;">${escapeHtml(description)}</p>
        <a href="${escapeHtml(articleUrl)}" style="display:inline-block;padding:11px 20px;background:#262223;color:#ddc6b6;text-decoration:none;font-weight:700;font-size:14px;border-radius:4px;border:2px solid #262223;">${escapeHtml(ctaText)}</a>
      </div>
      <div style="padding:16px 28px;border-top:1px dashed rgba(38,34,35,0.22);font-size:12px;color:#262223;opacity:0.65;">
        <p style="margin:0 0 6px;">${escapeHtml(footerNote)}</p>
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#262223;text-decoration:underline;">${escapeHtml(unsubText)}</a>
      </div>
    </div>
  </body>
</html>`;
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    const validUser = await verifyFirebaseIdToken(idToken);
    if (!validUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as NotifyRequestBody;
    const {
      postId,
      title,
      description,
      readingTime,
      titleVi,
      descriptionVi,
      readingTimeVi,
      subscribers = [],
    } = body;

    if (!postId || !title) {
      return NextResponse.json({ error: "Missing postId or title" }, { status: 400 });
    }

    if (subscribers.length === 0) {
      return NextResponse.json({ configured: true, sent: 0, failed: 0, total: 0 });
    }

    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL || `${SITE_NAME} <onboarding@resend.dev>`;

    if (!resendKey) {
      return NextResponse.json({
        configured: false,
        sent: 0,
        failed: 0,
        total: subscribers.length,
        message: "RESEND_API_KEY is not configured in .env yet.",
      });
    }

    const articleUrl = `${SITE_URL}/${encodeURIComponent(postId)}`;
    let sent = 0;
    let failed = 0;

    for (const sub of subscribers) {
      const useVi = sub.lang === "vi" && Boolean(titleVi);
      const emailTitle = useVi && titleVi ? titleVi : title;
      const emailDesc = useVi && descriptionVi ? descriptionVi : description;
      const emailRead = useVi && readingTimeVi ? readingTimeVi : readingTime;
      const unsubscribeUrl = `${SITE_URL}/unsubscribe?email=${encodeURIComponent(
        sub.email
      )}&token=${encodeURIComponent(sub.unsubscribeToken)}`;

      const html = buildEmailHtml({
        title: emailTitle,
        description: emailDesc,
        readingTime: emailRead,
        articleUrl,
        unsubscribeUrl,
        isVi: useVi,
      });

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [sub.email],
          subject: useVi ? `Bài viết mới: ${emailTitle}` : `New article: ${emailTitle}`,
          html,
        }),
      });

      if (res.ok) {
        sent += 1;
      } else {
        failed += 1;
        console.error(`Resend failed for ${sub.email}:`, await res.text().catch(() => ""));
      }
    }

    return NextResponse.json({
      configured: true,
      sent,
      failed,
      total: subscribers.length,
    });
  } catch (error) {
    console.error("notify-subscribers error:", error);
    return NextResponse.json(
      { error: "Failed to notify subscribers" },
      { status: 500 }
    );
  }
}
