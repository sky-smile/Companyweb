import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { buildMetadata } from '@/lib/seo';
import styles from './company.module.css';

export const revalidate = 86400;

export const metadata: Metadata = buildMetadata({
  title: '关于我们 - 白银市伊博化工科技有限公司',
  description: '白银市伊博化工科技有限公司是一家2019年新建的高新技术企业，位于甘肃省白银市高新技术产业园银东精细化工园，占地70亩，总投资1.5亿元。',
  path: '/company',
});

export default function CompanyPage() {
  return (
    <>
      {/* ====== Hero 区域 ====== */}
      <section className={styles.hero}>
        <div className={styles.heroBg} />
        <div className={styles.heroPattern} />
        <div className={styles.heroGlow} />
        <div className={styles.heroGlow2} />
        <div className={`site-shell ${styles.heroContent}`}>
          <div className={styles.heroBadge}>
            <span className={styles.heroBadgeText}>About Us</span>
          </div>
          <h1 className={styles.heroTitle}>关于我们</h1>
          <p className={styles.heroSubtitle}>超越自我 · 追求卓越</p>
          <div className={styles.heroDivider} />
        </div>
      </section>

      {/* ====== 企业简介 ====== */}
      <section className={styles.section}>
        <div className="site-shell">
          <div className={styles.introGrid}>
            <div className={styles.introText}>
              <p style={{ marginBottom: 16 }}>
                白银市伊博化工科技有限公司是2019年新建高新技术企业，公司位于甘肃省白银市高新技术产业园银东精细化工园，占地70亩，总投资1.5亿元。
              </p>
              <p style={{ marginBottom: 16 }}>
                公司共设有3个总计10,000平方米标准化生产车间，总反应能力500,000升，包括由500升到10,000升的各种反应釜，可完成硝化、氯化、加氢还原、胺化、酰胺化、酰氯化、水解、乙酰乙酰化、氯磺化、酯化、氧化、磺化、通氯等各种化学反应。
              </p>
              <p>
                产品从公斤级到货柜级，公司储备的产品涉及有机颜料、农药、医药三大产业。公司配套设施完善，以优秀的专业团队、先进的管理制度致力于共同打造成一流精细化工生产企业。
              </p>
            </div>
            <div className={styles.introImageCard}>
              <Image
                src="/ppt-images/slide03_09.webp"
                alt="伊博化工厂区"
                width={560}
                height={320}
                className={styles.introImage}
              />
              <div className={styles.introCardOverlay}>
                <h3 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 700, color: '#fff' }}>组织架构</h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.8, color: 'rgba(255,255,255,0.85)' }}>
                  公司组织结构完善，确立了以总经理负责制的公司管理模式，下设常务副总、生产副总、营销副总等职能部门，组建了一支优秀人才的高素质管理团队。
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====== 企业数据 ====== */}
      <section className={styles.sectionDark}>
        <div className="site-shell">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionEyebrow}>By the Numbers</div>
            <h2 className={styles.sectionTitle}>实力见证</h2>
          </div>
          <div className={styles.statsGrid}>
            {[
              { value: '70', unit: '亩', label: '占地面积' },
              { value: '1.5', unit: '亿元', label: '总投资额' },
              { value: '10,000', unit: 'm²', label: '生产车间面积' },
              { value: '500,000', unit: '升', label: '总反应能力' },
            ].map((stat) => (
              <div key={stat.label} className={styles.statCard}>
                <div className={styles.statValue}>
                  {stat.value}<span className={styles.statUnit}>{stat.unit}</span>
                </div>
                <div className={styles.statLabel}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====== 企业文化 ====== */}
      <section className={styles.sectionAlt}>
        <div className="site-shell">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionEyebrow}>Corporate Culture</div>
            <h2 className={styles.sectionTitle}>企业文化</h2>
          </div>
          <div className={styles.cultureBanner}>
            <Image
              src="/ppt-images/slide04_08.webp"
              alt="伊博化工企业文化"
              width={900}
              height={400}
              className={styles.cultureBannerImg}
            />
          </div>
          <div className={styles.cultureGrid}>
            {[
              { icon: '🎯', title: '使命', desc: '安全第一，持续创新，打造一流精细化工生产企业。' },
              { icon: '🔭', title: '愿景', desc: '做强做优做大、幸福员工、回馈社会。' },
              { icon: '🏠', title: '精神', desc: '以人为本、以厂为家；博众所长、共铸伊博。' },
              { icon: '💡', title: '文化理念', desc: '科学、勤奋、团结，务实、高效。' },
              { icon: '💎', title: '核心价值观', desc: '创新、绩效、和谐、责任。' },
              { icon: '🙏', title: '行为准则', desc: '敬畏、谦恭、感恩。' },
            ].map((item) => (
              <div key={item.title} className={styles.cultureCard}>
                <div className={styles.cultureIcon}>{item.icon}</div>
                <h3 className={styles.cultureTitle}>{item.title}</h3>
                <p className={styles.cultureDesc}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====== 企业理念 ====== */}
      <section className={styles.sectionDark}>
        <div className="site-shell">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionEyebrow}>Company Concepts</div>
            <h2 className={styles.sectionTitle}>企业理念</h2>
          </div>
          <div className={styles.conceptsGrid}>
            {[
              { icon: '⚡', title: '执行', desc: '高效落地，说到做到' },
              { icon: '🤝', title: '诚信', desc: '以诚立信，以信兴业' },
              { icon: '🏆', title: '品质', desc: '质量赢得市场，诚信铸就品质' },
              { icon: '🔬', title: '创新', desc: '技术驱动，持续突破' },
              { icon: '🤲', title: '合作', desc: '博众所长，共铸伊博' },
              { icon: '🌐', title: '共赢', desc: '携手并进，互利发展' },
            ].map((item) => (
              <div key={item.title} className={styles.conceptCard}>
                <div className={styles.conceptIcon}>{item.icon}</div>
                <h3 className={styles.conceptTitle}>{item.title}</h3>
                <p className={styles.conceptDesc}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====== 总经理致辞 ====== */}
      <section className={styles.section}>
        <div className="site-shell">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionEyebrow}>Leadership</div>
            <h2 className={styles.sectionTitle}>总经理致辞</h2>
          </div>
          <div className={styles.speechLayout}>
            <div className={styles.speechPortrait}>
              <Image
                src="/ppt-images/slide05_01.webp"
                alt="总经理"
                width={200}
                height={280}
                className={styles.speechPortraitImg}
              />
            </div>
            <div className={styles.speechCard}>
              <div className={styles.speechQuote}>&ldquo;</div>
              <p className={styles.speechText}>
                各位亲爱的伊博科技同仁，欢迎您加盟伊博科技并将其作为您的事业和追求，这里将成为您事业腾飞的起点和生活的新天地！伊博科技于2019年10月开始动工建设，2021年元旦伊博科技以全新的面貌屹立在白银市银东精细化工园。
              </p>
              <p className={styles.speechText} style={{ marginTop: 16 }}>
                我们强调优秀的专业团队、先进的管理制度，致力于与各位同仁一起把伊博科技共同打造成为一流精细化工生产企业。在今后的发展道路上，我们将继续秉承&ldquo;以人为本，以厂为家；博众所长，共铸伊博&rdquo;的核心理念，立足国内，面向世界，创出一片属于自己的美好天地。
              </p>
              <div className={styles.speechSignature}>
                <p className={styles.speechName}>—— 总经理</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====== 设施展示 ====== */}
      <section className={styles.sectionAlt}>
        <div className="site-shell">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionEyebrow}>Our Facilities</div>
            <h2 className={styles.sectionTitle}>配套设施</h2>
          </div>
          <div className={styles.facilityGrid}>
            {[
              {
                icon: '🏢', name: '办公楼',
                img: '/ppt-images/slide07_05.webp',
                desc: '办公楼共有五层：一层设有化验室、中控室、食堂；二层为综合办、安环部、销售部、小会议室；三层为董事长办公室、总经理室、财务部、会议室、贵宾接待室；四层为职工生活区。',
              },
              {
                icon: '🔬', name: '化验室',
                img: '/ppt-images/slide08_09.webp',
                desc: '主要仪器设备有液相色谱仪、气相色谱仪、理化分析设备、1L加氢反应釜、小试分析间等。主要承担产品质量分析、过程检验分析、产品调试、实验研发等工作。',
              },
              {
                icon: '🎛️', name: '中控室',
                img: '/ppt-images/slide09_15.webp',
                desc: '采用先进的DCS系统，控制设备和工艺运行状况，及时调节参数，保证产品质量。重点监管危险化工工艺配备SIS系统，可执行相关安全联锁操作。',
              },
              {
                icon: '🍽️', name: '职工食堂',
                img: '/ppt-images/slide10_04.webp',
                desc: '为员工提供营养均衡的工作餐，关注员工健康与福利，营造温馨的企业大家庭氛围。',
              },
            ].map((item) => (
              <div key={item.name} className={styles.facilityCard}>
                <div className={styles.facilityImageWrap}>
                  <Image
                    src={item.img}
                    alt={item.name}
                    width={520}
                    height={300}
                    className={styles.facilityImage}
                  />
                </div>
                <div className={styles.facilityBody}>
                  <div className={styles.facilityHeader}>
                    <div className={styles.facilityIcon}>{item.icon}</div>
                    <h3 className={styles.facilityName}>{item.name}</h3>
                  </div>
                  <p className={styles.facilityDesc}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====== 生产车间 ====== */}
      <section className={styles.section}>
        <div className="site-shell">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionEyebrow}>Production Workshops</div>
            <h2 className={styles.sectionTitle}>生产车间</h2>
          </div>
          <div className={styles.workshopList}>
            <div className={styles.workshopCard}>
              <div className={styles.workshopImageRow}>
                <Image src="/ppt-images/slide11_12.webp" alt="综合车间" width={400} height={250} className={styles.workshopImage} />
                <Image src="/ppt-images/slide11_13.webp" alt="综合车间生产" width={400} height={250} className={styles.workshopImage} />
              </div>
              <h3 className={styles.workshopTitle}>综合车间</h3>
              <p className={styles.workshopText}>
                主要生产色酚AS-LC（2-羟基-3-萘甲酰基-4-氯-2,5-二甲氧基苯胺）、红色基DB-70（对氨基苯甲酰胺）、红色基OBS（2,5-二甲氧基-4-氨基-N-磺酰胺）、红色基ITR（3-氨基-N,N-二乙基-4-甲氧基苯磺酰胺）、DAT（2-氨基-5,8二甲氧基(1,2,4)三唑(1,5C)嘧啶）、红色基KD（3-氨基-4-甲氧基苯甲酰苯胺）等产品。
              </p>
            </div>
            <div className={styles.workshopCard}>
              <div className={styles.workshopImageRow}>
                <Image src="/ppt-images/slide12_31.webp" alt="磺酸车间" width={250} height={180} className={styles.workshopImageSm} />
                <Image src="/ppt-images/slide12_35.webp" alt="磺酸车间设备" width={250} height={180} className={styles.workshopImageSm} />
                <Image src="/ppt-images/slide13_35.webp" alt="磺酸车间加氢釜" width={250} height={180} className={styles.workshopImageSm} />
                <Image src="/ppt-images/slide14_36.webp" alt="磺酸车间压滤机" width={250} height={180} className={styles.workshopImageSm} />
              </div>
              <h3 className={styles.workshopTitle}>磺酸车间</h3>
              <p className={styles.workshopText}>
                配备多层反应釜系统，包括500L至6000L搪瓷反应釜、3000L和5000L不锈钢加氢釜（3.0兆帕）、罗茨真空机组、水冲泵、空压机、软化水处理装置、衬塑离心机、隔膜式压滤机、厢式压滤机、钯碳过滤器等先进设备，满足各类精细化工反应需求。
              </p>
            </div>
            <div className={styles.workshopCard}>
              <div className={styles.workshopImageRow}>
                <Image src="/ppt-images/slide15_31.webp" alt="成品仓库" width={250} height={180} className={styles.workshopImageSm} />
                <Image src="/ppt-images/slide15_32.webp" alt="甲类仓库" width={250} height={180} className={styles.workshopImageSm} />
                <Image src="/ppt-images/slide15_35.webp" alt="甲类罐区" width={250} height={180} className={styles.workshopImageSm} />
                <Image src="/ppt-images/slide15_34.webp" alt="丁类罐区" width={250} height={180} className={styles.workshopImageSm} />
              </div>
              <h3 className={styles.workshopTitle}>仓库与罐区</h3>
              <p className={styles.workshopText}>
                设有成品仓库、甲类仓库、丙类仓库、甲类罐区和丁类罐区。甲类罐区储存盐酸、浓硫酸、液碱、硫酸亚铁等；丁类罐区储存氯苯、氨水、甲醇、发烟硫酸、硫酸二甲酯、硝酸、次氯酸钠、氯磺酸等。管理规范，标识清晰，确保安全存储。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ====== 辅助设备与环保 ====== */}
      <section className={styles.sectionAlt}>
        <div className="site-shell">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionEyebrow}>Equipment & Environment</div>
            <h2 className={styles.sectionTitle}>辅助设备与环保设施</h2>
          </div>
          <div className={styles.facilityGrid}>
            <div className={styles.facilityCard}>
              <div className={styles.facilityImageWrap}>
                <Image
                  src="/ppt-images/slide16_19.webp"
                  alt="辅助设备"
                  width={520}
                  height={300}
                  className={styles.facilityImage}
                />
              </div>
              <div className={styles.facilityBody}>
                <div className={styles.facilityHeader}>
                  <div className={styles.facilityIcon}>⚙️</div>
                  <h3 className={styles.facilityName}>辅助设备</h3>
                </div>
                <p className={styles.facilityDesc}>
                  配备燃气锅炉、制氮机、RTO炉（蓄热式热氧化炉）、制冷机等核心辅助设备，为生产运营提供稳定可靠的能源保障与工艺支持。
                </p>
              </div>
            </div>
            <div className={styles.facilityCard}>
              <div className={styles.facilityImageWrap}>
                <Image
                  src="/ppt-images/slide17_20.webp"
                  alt="环保设备"
                  width={520}
                  height={300}
                  className={styles.facilityImage}
                />
              </div>
              <div className={styles.facilityBody}>
                <div className={styles.facilityHeader}>
                  <div className={styles.facilityIcon}>🌿</div>
                  <h3 className={styles.facilityName}>环保设备</h3>
                </div>
                <p className={styles.facilityDesc}>
                  建有完善的污水处理系统，包括三效蒸发装置、尾气焚烧炉和环保池等设备。严格执行环保标准，实现清洁生产、绿色发展，践行企业环保责任。
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====== CTA ====== */}
      <section className={styles.ctaSection}>
        <div className="site-shell">
          <div className={styles.ctaContent}>
            <h2 className={styles.ctaTitle}>期待与您携手共创未来</h2>
            <p className={styles.ctaDesc}>
              无论您有任何合作意向或咨询需求，我们都乐意为您提供专业的解决方案。
            </p>
            <Link href="/contact" className={styles.ctaButton}>
              联系我们
              <span className={styles.ctaButtonArrow}>→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
