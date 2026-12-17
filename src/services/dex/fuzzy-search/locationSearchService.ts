import Fuse from "fuse.js";
import locationListRaw from "../../../../public/json/locations-list.json";

import type { LocationInfo } from "~/api/dataExtraction/extractLocationInfo";

const locationList = locationListRaw as unknown as LocationInfo[];

class LocationSearchService {
  private fuse: Fuse<LocationInfo>;

  constructor() {
    this.fuse = new Fuse(locationList, {
      keys: ["name"],
      threshold: 0.3,
    });
  }

  search(query: string): LocationInfo[] {
    if (!query) {
      return locationList.slice(0, 25);
    }

    return this.fuse.search(query).slice(0, 25).map((result) => result.item);
  }

  getByName(name: string): LocationInfo | undefined {
    return locationList.find(
      (location) => location.name.toLowerCase() === name.toLowerCase(),
    );
  }
}

export const locationSearchService = new LocationSearchService();
