import { Controller, Get, Param, Query } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller("catalog")
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get("categories")
  listCategories() {
    return this.catalogService.listCategories();
  }

  @Get("components")
  listComponents(@Query("category") category?: string) {
    return this.catalogService.listComponents(category);
  }

  @Get("prebuilt-sets")
  listPrebuiltSets() {
    return this.catalogService.listPrebuiltSets();
  }

  @Get("prebuilt-sets/:id")
  getPrebuiltSet(@Param("id") id: string) {
    return this.catalogService.getPrebuiltSet(id);
  }
}
