import { NextResponse } from "next/server";
import { getConnectedUser, setConnectedUser, getUserGoals, setUserGoals, UserGoal } from "@/lib/queries-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const [user, goals] = await Promise.all([getConnectedUser(), getUserGoals()]);
  return NextResponse.json({ user, goals });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, username, goal, goalId, completed, current } = body;

    if (action === "connect") {
      const user = await setConnectedUser(username);
      if (!user) {
        return NextResponse.json({ error: "Failed to resolve Roblox user" }, { status: 400 });
      }
      return NextResponse.json({ success: true, user });
    }

    if (action === "disconnect") {
      await setConnectedUser("");
      return NextResponse.json({ success: true });
    }

    if (action === "addGoal") {
      const goals = await getUserGoals();
      const newGoal: UserGoal = {
        id: Math.random().toString(36).substring(2, 9),
        title: goal.title,
        kind: goal.kind,
        target: Number(goal.target) || 0,
        current: Number(goal.current) || 0,
        deadline: goal.deadline || undefined,
        completed: false,
        gameId: goal.gameId || undefined,
        gameName: goal.gameName || undefined
      };
      goals.push(newGoal);
      await setUserGoals(goals);
      return NextResponse.json({ success: true, goals });
    }

    if (action === "updateGoal") {
      let goals = await getUserGoals();
      goals = goals.map((g) => {
        if (g.id === goalId) {
          return {
            ...g,
            completed: completed !== undefined ? completed : g.completed,
            current: current !== undefined ? Number(current) : g.current,
            gameId: body.gameId !== undefined ? body.gameId : g.gameId,
            gameName: body.gameName !== undefined ? body.gameName : g.gameName
          };
        }
        return g;
      });
      await setUserGoals(goals);
      return NextResponse.json({ success: true, goals });
    }

    if (action === "deleteGoal") {
      let goals = await getUserGoals();
      goals = goals.filter((g) => g.id !== goalId);
      await setUserGoals(goals);
      return NextResponse.json({ success: true, goals });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (e) {
    console.error("[user-goals-api] Error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
