import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export interface Route {
  from: string | null;
  to: string | null;
}

export interface Favourite {
  from: string;
  to: string;
}

const emptyRoute = { from: null, to: null };

/** Keep the last search separate so changing stations never changes a favourite. */
export function useRoutes() {
  const [route, setRoute] = useState<Route>(emptyRoute);
  const [favourites, setFavourites] = useState<Favourite[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet(["route", "favourites"])
      .then(([[, last], [, saved]]) => {
        if (last) setRoute(JSON.parse(last));
        if (saved) setFavourites(JSON.parse(saved));
      })
      .catch((error) => console.warn("Reading saved routes", error))
      .finally(() => setReady(true));
  }, []);

  const updateRoute = (next: Route) => {
    setRoute(next);
    AsyncStorage.setItem("route", JSON.stringify(next)).catch((error) => console.warn("Saving last route", error));
  };

  const selected = favourites.find((item) => item.from === route.from && item.to === route.to);
  const toggleFavourite = async () => {
    const { from, to } = route;
    if (!from || !to) return;
    const next = selected ? favourites.filter((item) => item !== selected) : [{ from, to }, ...favourites];
    try {
      await AsyncStorage.setItem("favourites", JSON.stringify(next));
      setFavourites(next);
    } catch (error) {
      console.warn("Saving favourites", error);
    }
  };

  return { route, ready, updateRoute, favourites, selected, toggleFavourite };
}
