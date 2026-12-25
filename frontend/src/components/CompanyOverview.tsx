import styles from './CompanyOverview.module.css';

const highlights = [
  { value: '2019', unit: '年', label: '新建高新技术企业' },
  { value: '70', unit: '亩', label: '厂区占地面积' },
  { value: '10,000', unit: '㎡', label: '标准化生产车间' },
  { value: '500,000', unit: 'L', label: '总反应能力' },
];

const reactions = [
  '硝化',
  '氯化',
  '加氢还原',
  '胺化',
  '酰胺化',
  '酰氯化',
  '水解',
  '乙酰乙酰化',
  '氯磺化',
  '酯化',
  '氧化',
  '磺化',
  '通氯',
];

const sections = [
  {
    key: 'capacity',
    title: '反应能力',
    wide: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 3h6" />
        <path d="M10 3v6.5L5.5 17a2 2 0 0 0 1.7 3h9.6a2 2 0 0 0 1.7-3L14 9.5V3" />
        <path d="M7.5 15h9" />
        <path d="M10.5 18h.01" />
        <path d="M14 18h.01" />
      </svg>
    ),
    content: (
      <>
        <p className={styles.cardText}>
          总反应能力 <strong>500,000 升</strong>，配备 <strong>500 升至 10,000 升</strong>多规格反应釜，可完成多种化学反应：
        </p>
        <div className={styles.tags} aria-label="可完成的化学反应">
          {reactions.map((item) => (
            <span key={item} className={styles.tag}>{item}</span>
          ))}
        </div>
      </>
    ),
  },
  {
    key: 'facility',
    title: '生产设施',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21V9l6 3V9l6 3V7l6 3v11H3Z" />
        <path d="M7 17h2" />
        <path d="M13 17h2" />
      </svg>
    ),
    content: (
      <p className={styles.cardText}>
        共设有 <strong>3 个</strong>标准化生产车间，总计 <strong>10,000 平方米</strong>。
      </p>
    ),
  },
  {
    key: 'products',
    title: '产品领域',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
        <path d="m4 7.5 8 4.5 8-4.5" />
        <path d="M12 12v9" />
      </svg>
    ),
    content: (
      <p className={styles.cardText}>
        产品覆盖<strong>公斤级到货柜级</strong>，储备产品涉及染料有机颜料、农药、医药、电子化学三大产业几十种中间体产品。
      </p>
    ),
  },
  {
    key: 'environment',
    title: '环保配套',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21c-4.4 0-7-2.9-7-7 0-3.4 2.9-6.3 5.5-8.5.8-.7 2.2-.7 3 0C16.1 7.7 19 10.6 19 14c0 4.1-2.6 7-7 7Z" />
        <path d="M12 21v-7" />
        <path d="M12 16c1.7 0 3-1.2 3-2.8" />
      </svg>
    ),
    content: (
      <p className={styles.cardText}>
        配套设施完善，建有<strong>日处理 500 吨</strong>高浓度废水处理设施、废气焚烧 RTO 及固废焚烧炉、高盐废水处理蒸发器。
      </p>
    ),
  },
  {
    key: 'custom',
    title: '定制服务',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 21v-7" />
        <path d="M4 10V3" />
        <path d="M12 21v-9" />
        <path d="M12 8V3" />
        <path d="M20 21v-5" />
        <path d="M20 12V3" />
        <path d="M2 14h4" />
        <path d="M10 12h4" />
        <path d="M18 16h4" />
      </svg>
    ),
    content: (
      <p className={styles.cardText}>
        公司也可根据客户需求进行<strong>定制产品生产</strong>。
      </p>
    ),
  },
];

export function CompanyOverview() {
  return (
    <div className={styles.wrapper}>
      <div className={styles.panel}>
        <div className={styles.panelTop}>
          <div className={styles.intro}>
            <div className={styles.kicker}>
              <span className={styles.kickerBar} aria-hidden="true" />
              企业概况
            </div>
            <h3 className={styles.heading}>白银市伊博化工科技有限公司</h3>
            <p className={styles.lead}>
              是 2019 年新建高新技术企业，公司位于甘肃省白银市高新技术产业园银东精细化工园，占地 70 亩。
            </p>
          </div>

          <dl className={styles.stats}>
            {highlights.map((item) => (
              <div key={item.label} className={styles.stat}>
                <dt className={styles.statLabel}>{item.label}</dt>
                <dd className={styles.statValue}>
                  {item.value}
                  <span className={styles.statUnit}>{item.unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={styles.divider} aria-hidden="true" />

        <div className={styles.grid}>
          {sections.map((section) => (
            <article
              key={section.key}
              className={section.wide ? `${styles.card} ${styles.cardWide}` : styles.card}
            >
              <div className={styles.cardHead}>
                <span className={styles.icon}>{section.icon}</span>
                <h4 className={styles.cardTitle}>{section.title}</h4>
              </div>
              {section.content}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
