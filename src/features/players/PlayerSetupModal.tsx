"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
import { Modal } from "@/components/modals/Modal";
import { Button } from "@/components/buttons/Button";
import { Avatar } from "@/components/cards/Avatar";
import { inputCls } from "@/components/cards/ui";
import { AVATAR_COLORS, AVATAR_EMOJIS } from "@/config/theme";
import { FINGER_COLORS, shuffled } from "@/config/finger-colors";
import { useApp } from "@/lib/store";
import { uid } from "@/lib/utils";
import type { GameMeta, Player } from "@/types";

/** Pass-and-play setup: who's playing on this device + how many turns each. */
export function PlayerSetupModal({ game, open, onClose }: { game: GameMeta; open: boolean; onClose: () => void }) {
  const { user, startSession } = useApp();
  const router = useRouter();
  const [names, setNames] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [rounds, setRounds] = useState(game.oneShot ? 1 : game.rounds);
  const [order] = useState(() => shuffled(FINGER_COLORS)); // random colour for every player (Finger Picker)
  const col = (i: number) => order[i % order.length];
  if (!user) return null;
  const total = 1 + names.length;
  const needed = Math.max(0, game.min - total);
  const add = () => { const n = draft.trim(); if (!n || total >= game.max) return; setNames([...names, n.slice(0, 14)]); setDraft(""); };

  const start = () => {
    const tintOf = (i: number) => (game.oneShot ? { tint: col(i).hex, tintName: col(i).name } : {});
    const players: Player[] = [{ id: "me", name: user.username, avatar: user.avatar, isMe: true, ...tintOf(0) }, ...names.map((n, i) => ({ id: uid("p"), name: n, avatar: { emoji: AVATAR_EMOJIS[(i * 3 + 1) % AVATAR_EMOJIS.length], color: AVATAR_COLORS[(i + 1) % AVATAR_COLORS.length] }, ...tintOf(i + 1) }))];
    startSession({ gameId: game.id, players, rounds: game.oneShot ? 1 : rounds });
    router.push(`/play/${game.id}`);
  };

  return (
    <Modal open={open} onClose={onClose} title="Who's playing?">
      <p className="-mt-2 mb-4 text-[14px] text-ink2">{game.oneShot ? "Everyone plays together on one screen" : "Pass-and-play on this device"} · {game.min === game.max ? game.min : `${game.min}–${game.max}`} players</p>
      <ul className="mb-3 space-y-2">
        <li className="flex items-center gap-3 rounded-2xl bg-soft p-2.5"><Avatar avatar={user.avatar} size={40} /><span className="flex-1 font-extrabold">{user.username} <span className="text-[12px] font-bold text-ink2">(you)</span></span>{game.oneShot && <span className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-extrabold"><span className="h-3.5 w-3.5 rounded-full" style={{ background: col(0).hex }} />{col(0).name}</span>}</li>
        {names.map((n, i) => (
          <li key={i} className="flex items-center gap-3 rounded-2xl bg-soft p-2.5">
            <Avatar avatar={{ emoji: AVATAR_EMOJIS[(i * 3 + 1) % AVATAR_EMOJIS.length], color: AVATAR_COLORS[(i + 1) % AVATAR_COLORS.length] }} size={40} />
            <span className="flex-1 font-extrabold">{n}</span>
            {game.oneShot && <span className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-extrabold"><span className="h-3.5 w-3.5 rounded-full" style={{ background: col(i + 1).hex }} />{col(i + 1).name}</span>}
            <button aria-label={`Remove ${n}`} onClick={() => setNames(names.filter((_, k) => k !== i))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white"><X className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      {total < game.max && (
        <form onSubmit={(e) => { e.preventDefault(); add(); }} className="mb-5 flex gap-2">
          <input aria-label="Player name" className={`${inputCls} h-12`} placeholder="Add a player name" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={14} />
          <Button type="submit" variant="dark" aria-label="Add player" className="px-4"><Plus className="h-5 w-5" /></Button>
        </form>
      )}
      {game.oneShot ? <p className="mb-5 rounded-2xl bg-soft p-3 text-[13.5px] text-ink2">Each player gets a random colour. Everyone puts one finger on the screen, and one finger is picked for the dare. No rounds.</p> : <div className="mb-5 flex items-center justify-between rounded-2xl bg-soft p-3">
        <div><p className="font-extrabold">Turns each</p><p className="text-[12.5px] text-ink2">More turns, longer game</p></div>
        <div className="flex items-center gap-3">
          <button aria-label="Fewer turns" onClick={() => setRounds(Math.max(1, rounds - 1))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-card active:scale-90"><Minus className="h-4 w-4" /></button>
          <span className="w-5 text-center font-mono text-[18px] font-bold">{rounds}</span>
          <button aria-label="More turns" onClick={() => setRounds(Math.min(5, rounds + 1))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-card active:scale-90"><Plus className="h-4 w-4" /></button>
        </div>
      </div>}
      <Button size="lg" full disabled={needed > 0} onClick={start}>{needed > 0 ? `Add ${needed} more player${needed > 1 ? "s" : ""}` : "Start game"}</Button>
    </Modal>
  );
}
