"use client";

import { useState, useTransition } from "react";
import type { Member } from "@/lib/types";
import { PixarAvatar } from "./PixarAvatar";
import { finishCharacter, regenerateCharacter } from "@/lib/actions";
import { btn } from "./ui";

/**
 * The "photo → Pixar character" studio.
 * The AI pipeline is stubbed: regeneration bumps the character variant after a
 * simulated queue, with the same states production needs (queued → generating →
 * pick one of the variations → cached everywhere).
 */
export function CharacterStudio({ member, canEdit, ring }: { member: Member; canEdit: boolean; ring?: string }) {
  const [phase, setPhase] = useState<"idle" | "generating" | "choose">(member.characterStatus === "generating" ? "choose" : "idle");
  const [, start] = useTransition();
  const left = member.regenerationCap - member.regenerationsUsed;
  const preview: Member = { ...member, avatar: { ...member.avatar, variant: member.avatar.variant + 1 } };

  function regenerate() {
    setPhase("generating");
    start(() => regenerateCharacter(member.id));
    // simulated generation queue — production: poll the job status endpoint
    setTimeout(() => setPhase("choose"), 2400);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        {phase === "generating" ? (
          <div className="animate-pop grid h-40 w-40 place-items-center rounded-full border-4 border-dashed border-teal bg-teal-soft">
            <span className="inline-block animate-spin text-4xl [animation-duration:2.4s]" aria-hidden>🎨</span>
            <span className="sr-only">Your character is being created</span>
          </div>
        ) : (
          <div key={phase} className="animate-pop">
            <span className="block animate-bob">
              <PixarAvatar member={phase === "choose" ? preview : member} size={160} ring={ring} celebrating={false} />
            </span>
          </div>
        )}
      </div>

      {phase === "generating" && (
        <p className="text-center text-sm font-extrabold text-teal-deep">
          Painting a new {member.nickname ?? member.fullName.split(" ")[0]}…
          <span className="block text-[12px] font-bold text-ink-faint">the character studio is mixing colors 🖌️</span>
        </p>
      )}

      {phase === "choose" && (
        <div className="animate-pop flex flex-col items-center gap-2">
          <p className="text-sm font-extrabold text-ink-soft">A fresh look! Keep it?</p>
          <div className="flex gap-2">
            <button className={btn.teal + " !px-4 !py-1.5 !text-sm"} onClick={() => { setPhase("idle"); start(() => finishCharacter(member.id, true)); }}>
              Keep this one
            </button>
            <button className={btn.soft + " !px-4 !py-1.5 !text-sm"} onClick={() => { setPhase("idle"); start(() => finishCharacter(member.id, false)); }}>
              Back to the old me
            </button>
          </div>
        </div>
      )}

      {phase === "idle" && canEdit && !member.deathDate && (
        <div className="flex flex-col items-center gap-1">
          <button className={btn.soft + " !text-[13px]"} onClick={regenerate} disabled={left <= 0}>
            ✨ Regenerate character
          </button>
          <span className="text-[11.5px] font-bold text-ink-faint">
            {left > 0 ? `${left} of ${member.regenerationCap} regenerations left` : "Regeneration limit reached"}
          </span>
        </div>
      )}
    </div>
  );
}
