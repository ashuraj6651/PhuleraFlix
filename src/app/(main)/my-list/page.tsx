import { requirePageUser } from "@/lib/permissions";
import { getMyListCards } from "@/services/movie.service";
import { MyListGrid } from "@/components/movie/my-list-grid";

export const dynamic = "force-dynamic";
export const metadata = { title: "My List" };

export default async function MyListPage() {
  const user = await requirePageUser();
  const cards = await getMyListCards(user.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">My List</h1>
        <p className="text-sm text-muted-foreground">
          Titles you saved to watch later. Everything here is published and ready when you are.
        </p>
      </div>
      <MyListGrid initialCards={cards} />
    </div>
  );
}
