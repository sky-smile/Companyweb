import { Injectable } from '@nestjs/common';
import { AuthenticatedAdminUser } from '@/common/types/authenticated-request.type';
import { sanitizeDtoContent } from '@/common/utils/html-sanitizer';
import { formatPaginatedResult } from '@/common/utils/paginate';
import { CACHE_TAGS } from '@/common/constants/cache-tags';
import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { ListQueryDto } from '@/common/dto/list-query.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductRepository } from './product.repository';
import { CacheRevalidationService } from '../cache-revalidation/cache-revalidation.service';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly cacheRevalidation: CacheRevalidationService,
  ) {}

  listCategories() {
    return this.productRepository.listCategories();
  }

  createCategory(dto: CreateProductCategoryDto) {
    return this.productRepository.createCategory(dto);
  }

  updateCategory(id: string, dto: UpdateProductCategoryDto) {
    return this.productRepository.updateCategory(id, dto);
  }

  deleteCategory(id: string) {
    return this.productRepository.deleteCategory(id);
  }

  async list(query: ListQueryDto, publicOnly = false) {
    const { page = 1, pageSize = 10, keyword } = query;
    const { items, total } = await this.productRepository.listProductsPaginated(page, pageSize, keyword, publicOnly);
    return formatPaginatedResult(items, total, page, pageSize);
  }

  detail(id: string, publicOnly = false) {
    return this.productRepository.detail(id, publicOnly);
  }

  async create(dto: CreateProductDto, currentUser: AuthenticatedAdminUser) {
    // 发布权限验证：无 product:publish 权限时强制状态为草稿
    if (dto.status === 1 && !currentUser.isSuperAdmin && !currentUser.permissions.includes('*:*') && !currentUser.permissions.includes('product:publish')) {
      dto = { ...dto, status: 0 };
    }
    const sanitizedDto = sanitizeDtoContent(dto);
    const result = await this.productRepository.create(sanitizedDto, currentUser.userId);
    this.cacheRevalidation.revalidate([CACHE_TAGS.PRODUCTS_LIST]).catch(() => {});
    return result;
  }

  async update(id: string, dto: UpdateProductDto, currentUser: AuthenticatedAdminUser) {
    // 发布权限验证：无 product:publish 权限时强制状态为草稿
    if (dto.status === 1 && !currentUser.isSuperAdmin && !currentUser.permissions.includes('*:*') && !currentUser.permissions.includes('product:publish')) {
      dto = { ...dto, status: 0 };
    }
    const sanitizedDto = sanitizeDtoContent(dto);
    const result = await this.productRepository.update(id, sanitizedDto, currentUser.userId);
    this.cacheRevalidation.revalidate([CACHE_TAGS.PRODUCTS_LIST, CACHE_TAGS.productDetail(id)]).catch(() => {});
    return result;
  }

  async delete(id: string) {
    const result = await this.productRepository.delete(id);
    this.cacheRevalidation.revalidate([CACHE_TAGS.PRODUCTS_LIST, CACHE_TAGS.productDetail(id)]).catch(() => {});
    return result;
  }
}
