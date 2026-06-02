import { Test, TestingModule } from '@nestjs/testing';
import { NewsService } from './news.service';
import { NewsRepository } from './news.repository';
import { CacheRevalidationService } from '../cache-revalidation/cache-revalidation.service';

// 模拟依赖
const mockNewsRepository = {
  listCategories: jest.fn(),
  createCategory: jest.fn(),
  updateCategory: jest.fn(),
  deleteCategory: jest.fn(),
  listNewsPaginated: jest.fn(),
  findNewsById: jest.fn(),
  createNews: jest.fn(),
  updateNews: jest.fn(),
  deleteNews: jest.fn(),
  listPublicNewsPaginated: jest.fn(),
  findPublicNewsById: jest.fn(),
};

const mockCacheRevalidation = {
  revalidate: jest.fn().mockResolvedValue(undefined),
};

describe('NewsService', () => {
  let service: NewsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NewsService,
        { provide: NewsRepository, useValue: mockNewsRepository },
        { provide: CacheRevalidationService, useValue: mockCacheRevalidation },
      ],
    }).compile();

    service = module.get<NewsService>(NewsService);

    // 重置所有模拟
    jest.clearAllMocks();
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('listCategories', () => {
    it('应该返回分类列表', async () => {
      const mockCategories = [
        { id: '1', name: '公司新闻', slug: 'company-news' },
        { id: '2', name: '行业动态', slug: 'industry' },
      ];
      mockNewsRepository.listCategories.mockResolvedValue(mockCategories);

      const result = await service.listCategories();

      expect(result).toEqual(mockCategories);
      expect(mockNewsRepository.listCategories).toHaveBeenCalled();
    });
  });

  describe('listNews', () => {
    it('应该返回分页的新闻列表', async () => {
      const mockResult = {
        items: [
          { id: '1', title: '新闻1', status: 1 },
          { id: '2', title: '新闻2', status: 0 },
        ],
        total: 2,
      };
      mockNewsRepository.listNewsPaginated.mockResolvedValue(mockResult);

      const result = await service.listNews({ page: 1, pageSize: 10 });

      expect(result.list).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
      expect(mockNewsRepository.listNewsPaginated).toHaveBeenCalledWith(1, 10, undefined);
    });

    it('应该支持关键词搜索', async () => {
      mockNewsRepository.listNewsPaginated.mockResolvedValue({ items: [], total: 0 });

      await service.listNews({ page: 1, pageSize: 10, keyword: '测试' });

      expect(mockNewsRepository.listNewsPaginated).toHaveBeenCalledWith(1, 10, '测试');
    });
  });

  describe('getNewsDetail', () => {
    it('应该返回新闻详情', async () => {
      const mockNews = {
        id: '1',
        title: '测试新闻',
        content: '<p>内容</p>',
        status: 1,
      };
      mockNewsRepository.findNewsById.mockResolvedValue(mockNews);

      const result = await service.getNewsDetail('1');

      expect(result).toEqual(mockNews);
      expect(mockNewsRepository.findNewsById).toHaveBeenCalledWith('1');
    });
  });

  describe('createNews', () => {
    const mockUser = {
      userId: '1',
      username: 'admin',
      isSuperAdmin: true,
      roles: ['admin'],
      permissions: ['*:*'],
      tokenVersion: 0,
    };

    it('应该创建新闻', async () => {
      const dto = {
        categoryId: '1',
        title: '新新闻',
        slug: 'new-news',
        content: '<p>内容</p>',
        status: 1,
      };
      const mockResult = { id: '1', ...dto };
      mockNewsRepository.createNews.mockResolvedValue(mockResult);

      const result = await service.createNews(dto as any, mockUser);

      expect(result).toEqual(mockResult);
      expect(mockNewsRepository.createNews).toHaveBeenCalled();
      expect(mockCacheRevalidation.revalidate).toHaveBeenCalled();
    });

    it('应该在无发布权限时强制设为草稿', async () => {
      const normalUser = {
        userId: '2',
        username: 'user',
        isSuperAdmin: false,
        roles: ['editor'],
        permissions: ['news:create'],
        tokenVersion: 0,
      };
      const dto = {
        categoryId: '1',
        title: '新新闻',
        slug: 'new-news',
        content: '<p>内容</p>',
        status: 1, // 尝试发布
      };
      mockNewsRepository.createNews.mockResolvedValue({ id: '1', ...dto, status: 0 });

      await service.createNews(dto as any, normalUser);

      // 验证传入 repository 的 dto.status 被改为 0
      const calledDto = mockNewsRepository.createNews.mock.calls[0][0];
      expect(calledDto.status).toBe(0);
    });
  });

  describe('updateNews', () => {
    const mockUser = {
      userId: '1',
      username: 'admin',
      isSuperAdmin: true,
      roles: ['admin'],
      permissions: ['*:*'],
      tokenVersion: 0,
    };

    it('应该更新新闻', async () => {
      const dto = { title: '更新标题' };
      const mockResult = { id: '1', title: '更新标题' };
      mockNewsRepository.updateNews.mockResolvedValue(mockResult);

      const result = await service.updateNews('1', dto, mockUser);

      expect(result).toEqual(mockResult);
      expect(mockNewsRepository.updateNews).toHaveBeenCalled();
    });
  });

  describe('deleteNews', () => {
    it('应该删除新闻', async () => {
      mockNewsRepository.deleteNews.mockResolvedValue({ affected: 1 });

      const result = await service.deleteNews('1');

      expect(result).toEqual({ affected: 1 });
      expect(mockNewsRepository.deleteNews).toHaveBeenCalledWith('1');
      expect(mockCacheRevalidation.revalidate).toHaveBeenCalled();
    });
  });
});
