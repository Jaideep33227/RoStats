"use client";
import * as React from "react";
import { User, Shield, Target, Plus, Trash2, CheckCircle2, Circle, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { compactNumber, fullNumber } from "@/lib/utils";

interface ConnectedUser {
  username: string;
  userId: number;
  displayName: string;
  headshotUrl: string;
  currentlyWearing: number[];
  inventoryValue: number;
  lastUpdated: string;
}

interface UserGoal {
  id: string;
  title: string;
  kind: "rap" | "ccu" | "visits" | "custom";
  target: number;
  current: number;
  deadline?: string;
  completed: boolean;
  gameId?: string;
  gameName?: string;
}

export function ConnectedAccountWidget({
  initialUser,
  initialGoals,
  trackedGames = [],
}: {
  initialUser: ConnectedUser | null;
  initialGoals: UserGoal[];
  trackedGames?: { universeId: number; name: string }[];
}) {
  const { toast } = useToast();
  const [user, setUser] = React.useState<ConnectedUser | null>(initialUser);
  const [goals, setGoals] = React.useState<UserGoal[]>(initialGoals);
  const [usernameInput, setUsernameInput] = React.useState("");
  const [connecting, setConnecting] = React.useState(false);

  // New Goal states
  const [showAddGoal, setShowAddGoal] = React.useState(false);
  const [goalKind, setGoalKind] = React.useState<"rap" | "ccu" | "visits" | "custom">("rap");
  const [goalTitle, setGoalTitle] = React.useState("");
  const [goalTarget, setGoalTarget] = React.useState("");
  const [goalCurrent, setGoalCurrent] = React.useState("");
  const [goalGameId, setGoalGameId] = React.useState("");

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;
    setConnecting(true);
    try {
      const res = await fetch("/api/user-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "connect", username: usernameInput }),
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setUsernameInput("");
        toast({ title: "Account Connected", description: `Successfully connected to ${data.user.displayName}!` });
      } else {
        toast({ title: "Connection Failed", description: data.error || "User not found.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Connection Error", description: "Failed to communicate with API.", variant: "destructive" });
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      const res = await fetch("/api/user-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      });
      if (res.ok) {
        setUser(null);
        toast({ title: "Account Disconnected", description: "Roblox account disconnected." });
      }
    } catch {
      toast({ title: "Error", description: "Failed to disconnect account." });
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    try {
      const selectedGame = trackedGames.find(g => String(g.universeId) === goalGameId);
      const res = await fetch("/api/user-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "addGoal",
          goal: {
            title: goalTitle,
            kind: goalKind,
            target: Number(goalTarget) || 0,
            current: Number(goalCurrent) || 0,
            gameId: (goalKind === "ccu" || goalKind === "visits") ? goalGameId || undefined : undefined,
            gameName: (goalKind === "ccu" || goalKind === "visits") ? selectedGame?.name || undefined : undefined,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setGoals(data.goals);
        setGoalTitle("");
        setGoalTarget("");
        setGoalCurrent("");
        setGoalGameId("");
        setShowAddGoal(false);
        toast({ title: "Goal Created", description: "Monthly goal added successfully!" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to add goal." });
    }
  };

  const handleToggleGoal = async (goalId: string, completed: boolean) => {
    try {
      const res = await fetch("/api/user-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateGoal", goalId, completed }),
      });
      const data = await res.json();
      if (data.success) {
        setGoals(data.goals);
      }
    } catch {
      toast({ title: "Error", description: "Failed to update goal." });
    }
  };

  const handleUpdateCurrent = async (goalId: string, current: number) => {
    try {
      const res = await fetch("/api/user-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateGoal", goalId, current }),
      });
      const data = await res.json();
      if (data.success) {
        setGoals(data.goals);
      }
    } catch {
      toast({ title: "Error", description: "Failed to update goal." });
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    try {
      const res = await fetch("/api/user-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deleteGoal", goalId }),
      });
      const data = await res.json();
      if (data.success) {
        setGoals(data.goals);
        toast({ title: "Goal Deleted", description: "Goal removed." });
      }
    } catch {
      toast({ title: "Error", description: "Failed to delete goal." });
    }
  };

  return (
    <div className="space-y-6 font-body text-slate-100">
      {/* 1. Connected User Widget - Bento style */}
      <div className="bento-card">
        <div className="bento-header px-5 py-4 flex items-center gap-2">
          <User className="h-4.5 w-4.5 text-[#ec4899]" />
          <h3 className="font-display font-bold text-xs tracking-wider uppercase">Profile Connection</h3>
        </div>

        <div className="p-5 bg-[#12131a]">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 bg-slate-900/50 p-3.5 rounded-lg border border-[#1f222e]">
                <img
                  src={user.headshotUrl}
                  alt={user.displayName}
                  className="h-12 w-12 rounded-full border border-[#242735] object-cover bg-slate-800"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate flex items-center gap-1.5 text-white">
                    {user.displayName}
                    <span title="Connected" className="shrink-0 flex items-center">
                      <Shield className="h-4 w-4 text-[#ec4899] fill-[#ec4899]/10" />
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">@{user.username}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="bg-amber-500/5 rounded-lg p-3 border border-amber-500/10 text-center">
                  <div className="text-[9px] text-amber-500 uppercase font-black tracking-wider">Inventory RAP</div>
                  <div className="text-base font-bold font-mono text-amber-500 mt-1">
                    R$ {compactNumber(user.inventoryValue)}
                  </div>
                </div>
                <div className="bg-[#ec4899]/5 rounded-lg p-3 border border-[#ec4899]/10 text-center">
                  <div className="text-[9px] text-[#ec4899] uppercase font-black tracking-wider">Active Goals</div>
                  <div className="text-base font-bold font-mono text-[#ec4899] mt-1">
                    {goals.filter(g => !g.completed).length} / {goals.length}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <a
                  href="/connected"
                  className="bento-btn-secondary px-3 py-1.5 text-[10px] inline-flex items-center gap-1"
                >
                  Analyze Tracker →
                </a>
                <Button
                  onClick={handleDisconnect}
                  className="bento-btn-danger text-[10px] h-8 px-3 shrink-0"
                >
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                Connect your account by username to track outfits worn, created games, and calculate total inventory value.
              </p>
              <form onSubmit={handleConnect} className="flex gap-2">
                <Input
                  placeholder="Roblox Username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="h-9 text-xs bento-input flex-1"
                  disabled={connecting}
                />
                <Button type="submit" disabled={connecting || !usernameInput.trim()} className="bento-btn-primary h-9 px-4 shrink-0 text-xs">
                  {connecting ? "Loading..." : "Connect"}
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* 2. Monthly Goals Tracker - Bento style */}
      <div className="bento-card">
        <div className="bento-header px-5 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-4.5 w-4.5 text-[#ec4899]" />
            <h3 className="font-display font-bold text-xs tracking-wider uppercase">Month Targets</h3>
          </div>
          <Button
            size="sm"
            onClick={() => setShowAddGoal(!showAddGoal)}
            className="bento-btn-secondary h-7 px-2.5 text-[10px]"
          >
            {showAddGoal ? "Close" : "Add Goal"}
          </Button>
        </div>

        <div className="p-5 bg-[#12131a]">
          {showAddGoal && (
            <form onSubmit={handleAddGoal} className="bg-slate-900/50 border border-[#1f222e] p-4 rounded-lg mb-4 space-y-3">
              <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">New Goal Details</div>
              <div className="grid grid-cols-1 gap-2">
                <select
                  value={goalKind}
                  onChange={(e) => {
                    const kind = e.target.value as any;
                    setGoalKind(kind);
                    if (kind === "rap") {
                      setGoalTitle("Hit target Wearing RAP");
                    } else {
                      setGoalTitle("");
                    }
                  }}
                  className="bg-slate-950 border border-[#1f222e] rounded-md h-9 px-2 text-xs text-slate-100 focus:outline-none font-semibold focus:border-[#ec4899]"
                >
                  <option value="rap">RAP Goal (Auto-sync)</option>
                  <option value="ccu">CCU Goal (Auto-sync)</option>
                  <option value="visits">Visits Goal (Auto-sync)</option>
                  <option value="custom">Custom Goal</option>
                </select>
                <Input
                  placeholder="Title (e.g. 100k RAP)"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="h-9 text-xs bento-input"
                  required
                />
              </div>

              {(goalKind === "ccu" || goalKind === "visits") && (
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Link Tracked Game</label>
                  <select
                     value={goalGameId}
                     onChange={(e) => {
                       setGoalGameId(e.target.value);
                       const selectedGame = trackedGames.find(g => String(g.universeId) === e.target.value);
                       if (selectedGame) {
                         setGoalTitle(`Reach target for ${selectedGame.name}`);
                       }
                     }}
                     className="w-full bg-slate-950 border border-[#1f222e] rounded-md h-9 px-2.5 text-xs text-slate-100 focus:outline-none font-semibold focus:border-[#ec4899]"
                     required
                  >
                    <option value="">-- Select Game --</option>
                    {trackedGames.map((game) => (
                      <option key={game.universeId} value={String(game.universeId)}>
                        {game.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block mb-0.5">Current Value</label>
                  <Input
                    placeholder={
                      (goalKind === "rap" || goalKind === "ccu" || goalKind === "visits")
                        ? "Auto-synced"
                        : "Current Value"
                    }
                    type="number"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                    disabled={goalKind === "rap" || goalKind === "ccu" || goalKind === "visits"}
                    className="h-9 text-xs bento-input"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block mb-0.5">Target Value</label>
                  <Input
                    placeholder="Target Value"
                    type="number"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className="h-9 text-xs bento-input"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button size="sm" type="button" variant="ghost" onClick={() => setShowAddGoal(false)} className="h-8 text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5">
                  Cancel
                </Button>
                <Button size="sm" type="submit" className="bento-btn-primary h-8 px-4 text-xs">
                  Create Goal
                </Button>
              </div>
            </form>
          )}

          {goals.length === 0 ? (
            <p className="text-xs text-slate-500 font-semibold text-center py-6">No goals created for this month.</p>
          ) : (
            <div className="space-y-3">
              {goals.map((g) => {
                const progress = g.target > 0 ? Math.min(100, (g.current / g.target) * 100) : 0;
                return (
                  <div key={g.id} className="space-y-2 p-3.5 rounded-lg bg-slate-900/40 border border-[#1f222e] relative group hover:bg-[#181a24] transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        onClick={() => handleToggleGoal(g.id, !g.completed)}
                        className="mt-0.5 text-slate-500 hover:text-emerald-400 transition-colors shrink-0"
                      >
                        {g.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400 fill-emerald-500/10 shrink-0" />
                        ) : (
                          <Circle className="h-5 w-5 shrink-0" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-bold leading-tight text-slate-200 ${g.completed ? "line-through text-slate-500" : ""}`}>
                          {g.title}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1.5 font-mono flex-wrap">
                          <span className="bento-badge">{g.kind}</span>
                          {g.gameName && (
                            <span className="bg-sky-950/30 text-sky-400 px-1.5 py-0.5 rounded border border-sky-500/10 text-[9px] truncate max-w-[120px] font-bold">
                              🎮 {g.gameName}
                            </span>
                          )}
                          {(g.kind === "rap" || g.gameId) && (
                            <span className="bg-emerald-950/30 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/10 text-[9px] font-bold">
                              ⚡ AUTO
                            </span>
                          )}
                          <span className="text-slate-400 font-bold">· {compactNumber(g.current)} / {compactNumber(g.target)}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteGoal(g.id)}
                        className="opacity-0 group-hover:opacity-100 bento-btn-danger h-6.5 w-6.5 p-0 flex items-center justify-center shrink-0 rounded transition-opacity duration-150"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    {!g.completed && g.target > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="bento-progress-track w-full">
                          <div
                            className="bento-progress-fill transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-slate-400 font-mono font-bold">
                          <span>{progress.toFixed(0)}% Complete</span>
                          <div className="flex gap-2 items-center">
                            <button
                              onClick={() => handleUpdateCurrent(g.id, g.current + (g.target * 0.1))}
                              className="hover:text-[#ec4899] font-bold px-1 border border-[#1f222e] rounded bg-slate-950"
                            >
                              +10%
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
