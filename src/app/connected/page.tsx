import { getConnectedUser, getUserGoals } from "@/lib/queries-user";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { compactNumber, fullNumber } from "@/lib/utils";
import { Shield, Sparkles, User, Tag, HelpCircle, Star, Target, CheckCircle2, Activity } from "lucide-react";
import { getCatalogItemDetails, getAssetThumbnails } from "@/lib/roblox/api";

export const dynamic = "force-dynamic";

export default async function ConnectedUserPage() {
  const user = await getConnectedUser();
  const goals = await getUserGoals();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-12 page-enter">
        <Card className="bento-card border-none p-8 text-center bg-[#12131a]">
          <User className="h-12 w-12 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-black font-display text-white">No Connected Roblox Account</h2>
          <p className="text-xs text-slate-400 mt-2 max-w-md mx-auto font-bold leading-relaxed">
            Connect your Roblox profile on the homepage to start tracking outfits, inventory value, trading milestones, and monthly targets.
          </p>
          <a
            href="/"
            className="bento-btn-primary inline-flex h-9 items-center justify-center px-6 text-xs mt-6"
          >
            Go to Homepage
          </a>
        </Card>
      </div>
    );
  }

  // Fetch complete details for currently worn items from Roblox APIs + local DB metadata
  const searchItems = user.currentlyWearing.map(id => ({ id, itemType: "Asset" }));
  const catalogDetails = searchItems.length > 0
    ? await getCatalogItemDetails(searchItems)
    : [];

  const thumbnails = user.currentlyWearing.length > 0
    ? await getAssetThumbnails(user.currentlyWearing)
    : new Map<number, string>();

  const dbItems = user.currentlyWearing.length > 0
    ? await prisma.ugcLatest.findMany({
        where: { assetId: { in: user.currentlyWearing.map(BigInt) } }
      })
    : [];
  const dbItemMap = new Map(dbItems.map(item => [Number(item.assetId), item]));

  const ASSET_TYPE_NAMES: Record<number, string> = {
    2: "T-Shirt",
    8: "Hat",
    11: "Shirt",
    12: "Pants",
    17: "Head",
    18: "Face",
    19: "Gear",
    27: "Torso",
    28: "Right Arm",
    29: "Left Arm",
    30: "Left Leg",
    31: "Right Leg",
    41: "Hair",
    42: "Face Accessory",
    43: "Neck Accessory",
    44: "Shoulder Accessory",
    45: "Front Accessory",
    46: "Back Accessory",
    47: "Waist Accessory",
  };

  const wornItems = catalogDetails.map(detail => {
    const dbItem = dbItemMap.get(detail.id);
    const assetTypeLabel = detail.assetType != null ? ASSET_TYPE_NAMES[detail.assetType] || "UGC" : "UGC";
    const isLimited = detail.itemRestrictions?.includes("Limited") || detail.itemRestrictions?.includes("LimitedUnique") || dbItem?.isLimited || false;
    
    return {
      assetId: detail.id,
      name: detail.name,
      creatorName: detail.creatorName || dbItem?.creatorName || "Roblox",
      assetType: assetTypeLabel,
      isLimited,
      iconUrl: thumbnails.get(detail.id) || dbItem?.iconUrl || null,
      rap: dbItem?.rap ?? (isLimited ? null : detail.price ?? null),
      value: dbItem?.value ?? null,
    };
  });

  return (
    <div className="space-y-6 page-enter max-w-5xl mx-auto font-body text-slate-100">
      {/* Header Profile Cover - Bento styled */}
      <div className="bento-card">
        <div className="bento-header px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xs tracking-wider uppercase">
            <Shield className="h-4 w-4 text-[#ec4899]" /> Connected Profile Analysis
          </div>
        </div>

        <div className="p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 bg-[#12131a]">
          <img
            src={user.headshotUrl}
            alt={user.displayName}
            className="h-20 w-20 rounded-full border border-[#242735] object-cover bg-slate-800"
          />
          <div className="flex-1 text-center md:text-left space-y-1">
            <h1 className="text-2xl font-bold font-display tracking-tight flex items-center justify-center md:justify-start gap-2 pt-1 text-white">
              {user.displayName}
            </h1>
            <p className="text-xs text-slate-400 font-mono">@{user.username} · User ID: {user.userId}</p>
          </div>

          <div className="flex items-center gap-6 shrink-0 bg-slate-900/50 p-4 rounded-lg border border-[#1f222e]">
            <div className="text-center px-4">
              <div className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Wearing Valuation</div>
              <div className="text-xl font-bold font-mono text-amber-500 mt-1">
                R$ {fullNumber(user.inventoryValue)}
              </div>
            </div>
            <div className="h-8 w-px bg-[#1f222e]" />
            <div className="text-center px-4">
              <div className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Worn Assets</div>
              <div className="text-xl font-bold font-mono text-[#ec4899] mt-1">
                {user.currentlyWearing.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column: Milestones & Stats */}
        <div className="space-y-6 md:col-span-1">
          {/* Active Targets Bento */}
          <div className="bento-card">
            <div className="bento-header px-5 py-4 flex items-center gap-2">
              <Target className="h-4.5 w-4.5 text-[#ec4899]" />
              <h3 className="font-display font-bold text-xs tracking-wider uppercase">Milestones</h3>
            </div>
            
            <div className="p-5 bg-[#12131a] space-y-3">
              {goals.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center font-semibold">No active milestones created.</p>
              ) : (
                goals.map((g) => {
                  const progress = g.target > 0 ? Math.min(100, (g.current / g.target) * 100) : 0;
                  return (
                    <div key={g.id} className="space-y-2 bg-slate-900/40 p-3 rounded-lg border border-[#1f222e]">
                      <div className="flex justify-between items-center text-xs font-bold">
                        <span className={`text-slate-200 ${g.completed ? "line-through text-slate-500" : ""}`}>{g.title}</span>
                        <span className="font-mono text-slate-400 text-[10px]">{progress.toFixed(0)}%</span>
                      </div>
                      {g.gameName && (
                        <div className="text-[9px] text-[#ec4899] font-bold truncate">🎮 {g.gameName}</div>
                      )}
                      <div className="bento-progress-track w-full mt-1.5">
                        <div
                          className="bento-progress-fill transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Experience & Wearing Details */}
        <div className="md:col-span-2 space-y-6">
          {/* My Created Games Bento */}
          <div className="bento-card">
            <div className="bento-header px-5 py-4 flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-emerald-400" />
              <h3 className="font-display font-bold text-xs tracking-wider uppercase">My Created Games</h3>
            </div>

            <div className="p-5 bg-[#12131a] space-y-2">
              {user.games.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center font-semibold">No public experiences found for this account.</p>
              ) : (
                user.games.map((game) => (
                  <div key={game.universeId} className="bento-table-row flex items-center justify-between p-3 rounded-lg border border-[#1f222e] bg-[#12131a]/50 hover:bg-slate-800/10 transition-all gap-4">
                    <div className="flex items-center gap-3">
                      {game.iconUrl ? (
                        <img
                          src={game.iconUrl}
                          alt={game.name}
                          className="h-9 w-9 rounded-md object-cover border border-slate-900 bg-slate-800"
                        />
                      ) : (
                        <div className="h-9 w-9 bg-slate-900 rounded-md shrink-0 border border-slate-800" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate max-w-[200px] md:max-w-xs text-slate-100">{game.name}</div>
                        <div className="text-[9px] text-slate-400 font-mono">ID: {game.universeId}</div>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-4">
                      <div className="text-center">
                        <div className="text-[8px] text-slate-500 uppercase font-black">CCU</div>
                        <div className="font-mono text-xs font-bold text-[#ec4899]">
                          {compactNumber(game.playing)}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-[8px] text-slate-500 uppercase font-black">Visits</div>
                        <div className="font-mono text-xs font-bold text-slate-300">
                          {compactNumber(game.visits)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Currently Wearing Items Bento */}
          <div className="bento-card">
            <div className="bento-header px-5 py-4 flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="font-display font-bold text-xs tracking-wider uppercase">Currently Wearing Items</h3>
            </div>

            <div className="p-5 bg-[#12131a]">
              {wornItems.length === 0 ? (
                <div className="text-center py-10">
                  <Tag className="h-8 w-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-xs text-slate-500 font-semibold">No tracked UGC items found in active outfits.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {wornItems.map((item) => (
                    <div
                      key={item.assetId.toString()}
                      className={`bento-table-row flex items-center justify-between p-3 rounded-lg border bg-[#12131a]/50 hover:bg-slate-800/10 transition-all gap-3 ${
                        item.isLimited ? "border-[#ec4899]/30" : "border-[#1f222e]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.iconUrl ? (
                          <img
                            src={item.iconUrl}
                            alt={item.name}
                            className="h-10 w-10 rounded-md object-cover border border-slate-900 bg-slate-800"
                          />
                        ) : (
                          <div className="h-10 w-10 bg-slate-900 rounded-md shrink-0 border border-slate-800" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate text-slate-200">{item.name}</div>
                          <div className="text-[9px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                            <span>{item.assetType || "UGC"}</span>
                            {item.isLimited && <span className="text-[#ec4899] font-black text-[8px] tracking-wider uppercase">LIMITED</span>}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {item.rap != null ? (
                          <div className="font-mono text-xs font-bold text-amber-500">
                            R$ {fullNumber(item.rap)}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-500 font-bold">No RAP</div>
                        )}
                        {item.value && (
                          <div className="bento-badge inline-block text-[8px] px-1.5 py-0.5 mt-1">
                            {item.value}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
