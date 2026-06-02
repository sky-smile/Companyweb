import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { hashPassword } from '../../src/common/utils/password.util';

// 配置测试环境变量
process.env.DB_HOST = process.env.DB_HOST ?? '127.0.0.1';
process.env.DB_PORT = process.env.DB_PORT ?? '3306';
process.env.DB_NAME = process.env.DB_NAME ?? 'company_web';
process.env.DB_USER = process.env.DB_USER ?? 'root';
process.env.DB_PASSWORD = process.env.DB_PASSWORD ?? '';
process.env.DB_TYPE = process.env.DB_TYPE ?? 'mariadb';
process.env.UPLOAD_DIR = process.env.UPLOAD_DIR ?? 'uploads-e2e-test';
process.env.UPLOAD_BASE_URL = process.env.UPLOAD_BASE_URL ?? '/uploads';

describe('关键业务流程 E2E 测试', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let accessToken: string;
  let refreshToken: string;

  // 测试数据 ID
  let newsCategoryId: number;
  let newsId: number;
  let productCategoryId: number;
  let productId: number;
  let announcementId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    dataSource = app.get(DataSource);
    app.setGlobalPrefix('api');
    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    // 清理测试数据
    await dataSource.query('DELETE FROM admin_user_roles WHERE admin_user_id <> 1');
    await dataSource.query('DELETE FROM admin_users WHERE username <> ?', ['admin']);
    await dataSource.query('DELETE FROM announcements');
    await dataSource.query('DELETE FROM news');
    await dataSource.query('DELETE FROM news_categories');
    await dataSource.query('DELETE FROM products');
    await dataSource.query('DELETE FROM product_categories');

    // 重置管理员密码
    const adminPasswordHash = await hashPassword('Admin123456');
    await dataSource.query(
      'UPDATE admin_users SET password_hash = ? WHERE username = ?',
      [adminPasswordHash, 'admin'],
    );

    // 分配所有权限给超级管理员角色
    const permissionRows = await dataSource.query('SELECT id FROM permissions');
    await dataSource.query('DELETE FROM role_permissions WHERE role_id = 1');
    for (const row of permissionRows as Array<{ id: string }>) {
      await dataSource.query(
        'INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
        ['1', row.id],
      );
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. 认证与授权流程', () => {
    it('1.1 管理员登录成功', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'Admin123456',
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
      expect(response.body.data.profile.username).toBe('admin');
      expect(response.body.data.profile.isSuperAdmin).toBeTruthy();

      accessToken = response.body.data.accessToken;
      refreshToken = response.body.data.refreshToken;
    });

    it('1.2 登录失败 - 错误密码', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'WrongPassword',
        })
        .expect(201)
        .expect(({ body }) => {
          expect(body.code).not.toBe(0);
        });
    });

    it('1.3 获取用户资料', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect(({ body }) => {
          expect(body.code).toBe(0);
          expect(body.data.username).toBe('admin');
          expect(body.data.isSuperAdmin).toBeTruthy();
        });
    });

    it('1.4 刷新令牌', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();

      // 更新令牌用于后续测试
      accessToken = response.body.data.accessToken;
      refreshToken = response.body.data.refreshToken;
    });

    it('1.5 修改密码', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          oldPassword: 'Admin123456',
          newPassword: 'NewAdmin123456',
        })
        .expect(201)
        .expect(({ body }) => {
          expect(body.code).toBe(0);
        });

      // 用新密码重新登录
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'NewAdmin123456',
        })
        .expect(201);

      expect(loginResponse.body.code).toBe(0);
      accessToken = loginResponse.body.data.accessToken;
      refreshToken = loginResponse.body.data.refreshToken;

      // 恢复原密码
      await request(app.getHttpServer())
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          oldPassword: 'NewAdmin123456',
          newPassword: 'Admin123456',
        })
        .expect(201);
    });

    it('1.6 未认证访问被拒绝', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/profile')
        .expect(401);
    });
  });

  describe('2. 新闻管理流程', () => {
    it('2.1 创建新闻分类', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/admin/news-categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '公司动态',
          slug: 'company-news',
          sortOrder: 1,
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.name).toBe('公司动态');
      newsCategoryId = response.body.data.id;
    });

    it('2.2 创建新闻文章', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/admin/news')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: '测试新闻标题',
          slug: 'test-news',
          content: '<p>这是一篇测试新闻的内容</p>',
          categoryId: newsCategoryId,
          isTop: false,
          status: 'draft',
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.title).toBe('测试新闻标题');
      expect(response.body.data.status).toBe('draft');
      newsId = response.body.data.id;
    });

    it('2.3 更新新闻文章', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/admin/news/${newsId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: '更新后的新闻标题',
          content: '<p>更新后的内容</p>',
        })
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.title).toBe('更新后的新闻标题');
    });

    it('2.4 发布新闻文章', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/admin/news/${newsId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          status: 'published',
        })
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.status).toBe('published');
    });

    it('2.5 获取新闻列表（管理端）', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/admin/news')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.list.length).toBeGreaterThanOrEqual(1);
      expect(response.body.data.pagination.total).toBeGreaterThanOrEqual(1);
    });

    it('2.6 获取已发布新闻（公开 API）', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/public/news')
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.list.length).toBeGreaterThanOrEqual(1);
    });

    it('2.7 删除新闻文章', async () => {
      await request(app.getHttpServer())
        .delete(`/api/admin/news/${newsId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect(({ body }) => {
          expect(body.code).toBe(0);
        });

      // 验证已删除
      await request(app.getHttpServer())
        .get(`/api/admin/news/${newsId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });

  describe('3. 产品管理流程', () => {
    it('3.1 创建产品分类', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/admin/product-categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '化工产品',
          slug: 'chemical-products',
          sortOrder: 1,
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.name).toBe('化工产品');
      productCategoryId = response.body.data.id;
    });

    it('3.2 创建产品', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '测试产品',
          slug: 'test-product',
          summary: '产品简介',
          description: '<p>产品详细描述</p>',
          categoryId: productCategoryId,
          isHot: false,
          isNew: true,
          status: 'draft',
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.name).toBe('测试产品');
      productId = response.body.data.id;
    });

    it('3.3 更新产品信息', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/admin/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '更新后的产品名称',
          summary: '更新后的简介',
        })
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.name).toBe('更新后的产品名称');
    });

    it('3.4 发布产品', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/admin/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          status: 'published',
        })
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.status).toBe('published');
    });

    it('3.5 获取产品列表（管理端）', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/admin/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.list.length).toBeGreaterThanOrEqual(1);
    });

    it('3.6 获取已发布产品（公开 API）', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/public/products')
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.list.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('4. 公告管理流程', () => {
    it('4.1 创建公告', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/admin/announcements')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: '重要公告',
          content: '<p>这是一条重要公告</p>',
          sortOrder: 1,
          status: 'draft',
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.title).toBe('重要公告');
      announcementId = response.body.data.id;
    });

    it('4.2 更新公告', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/admin/announcements/${announcementId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: '更新后的公告',
          content: '<p>更新后的内容</p>',
        })
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.title).toBe('更新后的公告');
    });

    it('4.3 发布公告', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/admin/announcements/${announcementId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          status: 'published',
        })
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.status).toBe('published');
    });

    it('4.4 获取公告列表（管理端）', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/admin/announcements')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.list.length).toBeGreaterThanOrEqual(1);
    });

    it('4.5 获取已发布公告（公开 API）', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/public/announcements')
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.list.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('5. 权限控制流程', () => {
    let testRoleId: number;
    let testUserId: number;

    it('5.1 创建角色', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/roles')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '测试编辑',
          code: 'test-editor',
          description: '测试角色',
          permissionCodes: ['news:view', 'news:create', 'news:update'],
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.name).toBe('测试编辑');
      testRoleId = response.body.data.id;
    });

    it('5.2 创建用户并分配角色', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/admin-users')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          username: 'test-editor',
          password: 'Editor123456',
          nickname: '测试编辑员',
          roleIds: [testRoleId],
        })
        .expect(201);

      expect(response.body.code).toBe(0);
      expect(response.body.data.username).toBe('test-editor');
      testUserId = response.body.data.id;
    });

    it('5.3 测试用户登录', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          username: 'test-editor',
          password: 'Editor123456',
        })
        .expect(201);

      expect(response.body.code).toBe(0);

      const editorToken = response.body.data.accessToken;

      // 验证有权限的操作
      await request(app.getHttpServer())
        .get('/api/admin/news')
        .set('Authorization', `Bearer ${editorToken}`)
        .expect(200);

      // 验证无权限的操作
      await request(app.getHttpServer())
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${editorToken}`)
        .expect(403);
    });

    it('5.4 更新角色权限', async () => {
      await request(app.getHttpServer())
        .put(`/api/roles/${testRoleId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          permissionCodes: ['news:view', 'news:create', 'news:update', 'news:delete'],
        })
        .expect(200);
    });

    it('5.5 禁用用户', async () => {
      await request(app.getHttpServer())
        .patch(`/api/admin-users/${testUserId}/status`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 0 })
        .expect(200);

      // 验证禁用后无法登录
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          username: 'test-editor',
          password: 'Editor123456',
        })
        .expect(201)
        .expect(({ body }) => {
          expect(body.code).not.toBe(0);
        });
    });
  });

  describe('6. 站点配置流程', () => {
    it('6.1 获取站点设置', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/admin/site-settings')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.code).toBe(0);
    });

    it('6.2 更新站点设置', async () => {
      const response = await request(app.getHttpServer())
        .put('/api/admin/site-settings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          siteName: '测试企业名称',
          siteDescription: '测试企业描述',
          contactEmail: 'test@example.com',
        })
        .expect(200);

      expect(response.body.code).toBe(0);
    });

    it('6.3 获取公开站点设置', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/public/site-settings')
        .expect(200);

      expect(response.body.code).toBe(0);
      expect(response.body.data.siteName).toBe('测试企业名称');
    });
  });

  describe('7. 错误处理流程', () => {
    it('7.1 访问不存在的资源返回 404', async () => {
      await request(app.getHttpServer())
        .get('/api/admin/news/99999')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404)
        .expect(({ body }) => {
          expect(body.code).not.toBe(0);
          expect(body.message).toContain('不存在');
        });
    });

    it('7.2 验证失败返回 400', async () => {
      await request(app.getHttpServer())
        .post('/api/admin/news')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          // 缺少必填字段
          title: '',
        })
        .expect(400)
        .expect(({ body }) => {
          expect(body.code).not.toBe(0);
        });
    });

    it('7.3 无效令牌返回 401', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});
