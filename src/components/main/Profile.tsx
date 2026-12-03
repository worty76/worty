"use client";

import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useState } from "react";
import { socialLinks } from "../../utils/social-links";
import { fetchCollectionCached } from "@/lib/firestore-cache";

interface ProfileDoc {
  id: string;
  avatarUrl?: string;
}

export const Profile = () => {
  // Custom avatar set from the admin panel (profile/main doc). When none is
  // set, a themed placeholder is shown instead of any photo.
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const docs = await fetchCollectionCached<ProfileDoc>("profile");
        const main = docs.find((d) => d.id === "main");
        if (main?.avatarUrl) setAvatarUrl(main.avatarUrl);
      } catch {
        // keep the placeholder
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
      <div className="mg-frame relative shrink-0 w-[132px] h-[132px] sm:w-[150px] sm:h-[150px] md:hover:w-[224px] md:hover:h-[224px] transition-all duration-300">
        {loading ? (
          <div className="absolute inset-0 rounded-[4px] bg-white/[0.06] flex items-center justify-center">
            <div className="w-7 h-7 border-[3px] border-[rgb(var(--primary-text-rgb))] border-t-transparent rounded-full animate-spin opacity-60" />
          </div>
        ) : avatarUrl ? (
          <Image
            src={avatarUrl}
            fill
            alt="Le Thanh Dat"
            className="rounded-[4px] object-cover"
            sizes="(max-width: 768px) 150px, 224px"
          />
        ) : (
          <div className="absolute inset-0 rounded-[4px] bg-white/[0.06] flex items-center justify-center">
            <FontAwesomeIcon
              icon={faUser}
              className="secondary-color-text opacity-40"
              style={{ width: "48px", height: "48px" }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <p className="font-heading text-lg sm:text-xl font-bold tracking-tight secondary-color-text leading-snug">
            Le Thanh Dat
          </p>
          <p className="text-sm secondary-color-text opacity-70 italic mt-0.5">
            &ldquo;Simplicity is the ultimate sophistication.&rdquo;
          </p>
        </div>

        <div className="flex items-center gap-2">
          {socialLinks.map(({ uri, icon, label }, index) => (
            <a
              href={uri}
              key={index}
              aria-label={label}
              title={label}
              target="_blank"
              rel="noopener noreferrer"
              className="mg-icon-btn"
            >
              <FontAwesomeIcon icon={icon} className="w-4 h-4" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
