import { useEffect, useState } from 'react';
import { Card, Statistic, Spin, Segmented } from 'antd';
import { FileTextOutlined, FolderOutlined, TagsOutlined, EyeOutlined, ClockCircleOutlined, TeamOutlined, UserSwitchOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { getCateList } from '../../api/cate';
import { getTagCount } from '../../api/tag';
import { getArticleStats } from '../../api/article';

export default function DashboardPage() {
  const { t } = useTranslation(['dashboard', 'common']);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ articles: 0, cates: 0, tags: 0 });
  const [recentArticles, setRecentArticles] = useState<any[]>([]);
  const [trendData, setTrendData] = useState<{ dates: string[]; counts: number[] }>({ dates: [], counts: [] });
  const [cateDist, setCateDist] = useState<{ name: string; value: number }[]>([]);
  const [tagRank, setTagRank] = useState<{ name: string; value: number }[]>([]);
  const [viewRange, setViewRange] = useState<string>('month');
  const [viewRank, setViewRank] = useState<any[]>([]);
  const [hourlyData, setHourlyData] = useState<number[]>(Array(24).fill(0));
  const [visitorStats, setVisitorStats] = useState<any>({});
  const [, setDailyViewTrend] = useState<{ dates: string[]; counts: number[] }>({ dates: [], counts: [] });

  useEffect(() => {
    Promise.all([
      api.get('/article?page=1&size=100'),
      api.get('/cate'),
      api.post('/tag/list'),
      getCateList(),
      getTagCount(),
    ]).then(([articlesRes, cateRes, tagRes, cateCountRes, tagCountRes]: any[]) => {
      const articles = articlesRes.data?.result || [];
      setStats({
        articles: articlesRes.data?.total || 0,
        cates: (cateRes.data?.result || []).filter((item: any) => item.type === 'cate').length,
        tags: (tagRes.data as any[])?.length || 0,
      });
      setRecentArticles(articles.slice(0, 5));

      const now = Date.now();
      const dayMs = 86400000;
      const dayMap: Record<string, number> = {};
      for (let index = 29; index >= 0; index--) {
        const date = dayjs(now - index * dayMs).format('MM-DD');
        dayMap[date] = 0;
      }
      articles.forEach((item: any) => {
        const date = dayjs(Number(item.createTime || item.create_time)).format('MM-DD');
        if (dayMap[date] !== undefined) dayMap[date]++;
      });
      setTrendData({
        dates: Object.keys(dayMap),
        counts: Object.values(dayMap),
      });

      const catesList = (cateCountRes.data?.result || []).filter((item: any) => item.type === 'cate');
      setCateDist(catesList.map((item: any) => ({
        name: item.name || `ID:${item.id}`, value: item.articleCount || 0,
      })).slice(0, 10));

      const tagCounts = (tagCountRes.data || []).map((item: any) => ({
        name: item.name || `ID:${item.id}`,
        value: item.count || 0,
      }));
      setTagRank(tagCounts.sort((a: any, b: any) => b.value - a.value).slice(0, 10));

      setLoading(false);
    });
  }, []);

  useEffect(() => {
    getArticleStats(viewRange).then((res: any) => {
      const data = res.data || {};
      setViewRank((data.ranking || []).filter((record: any) => record.views > 0));

      const hours = Array(24).fill(0);
      (data.hourly || []).forEach((item: any) => { hours[item.hour] = item.views; });
      setHourlyData(hours);

      const dailyTrend = data.dailyTrend || [];
      setDailyViewTrend({
        dates: dailyTrend.map((item: any) => dayjs(item.date).format('MM-DD')),
        counts: dailyTrend.map((item: any) => item.views),
      });

      setVisitorStats(data.visitorStats || {});
    });
  }, [viewRange]);

  const lineOption = {
    tooltip: { trigger: 'axis' as const },
    grid: { left: 40, right: 16, bottom: 24, top: 12 },
    xAxis: { type: 'category' as const, data: trendData.dates, axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value' as const, minInterval: 1 },
    series: [{
      data: trendData.counts,
      type: 'line', smooth: true,
      lineStyle: { color: '#24315e', width: 2 },
      areaStyle: { color: 'rgba(36,49,94,.14)' },
      itemStyle: { color: '#24315e' },
    }],
  };

  const pieOption = {
    tooltip: { trigger: 'item' as const, formatter: '{b}: {c} ({d}%)' },
    series: [{
      type: 'pie', radius: ['32%', '58%'],
      data: cateDist.length > 0 ? cateDist : [{ name: t('common:noData'), value: 1 }],
      itemStyle: { borderRadius: 0, borderColor: '#f4efe3', borderWidth: 2 },
      label: { show: true, fontSize: 11, formatter: '{b}' },
      color: ['#24315e', '#b53a2d', '#315b61', '#d1a13b', '#201f1b', '#8b3e2f', '#6b7351', '#8c7657'],
    }],
  };

  const barOption = {
    tooltip: { trigger: 'axis' as const },
    grid: { left: 40, right: 16, bottom: 24, top: 12 },
    xAxis: { type: 'category' as const, data: tagRank.map(item => item.name), axisLabel: { rotate: 30, fontSize: 10 } },
    yAxis: { type: 'value' as const, minInterval: 1 },
    series: [{
      data: tagRank.map(item => item.value), type: 'bar', barWidth: '60%',
      itemStyle: { color: '#24315e', borderRadius: 0 },
    }],
  };

  const currentHour = new Date().getHours();
  const hourlyOption = {
    tooltip: { trigger: 'axis' as const, formatter: (params: any) => `${params[0].name}:00 - ${params[0].value} ${t('dashboard:views')}` },
    grid: { left: 40, right: 16, bottom: 28, top: 12 },
    xAxis: { type: 'category' as const, data: Array.from({ length: 24 }, (_, index) => `${index}`), axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value' as const, minInterval: 1 },
    series: [{
      data: hourlyData.map((value, index) => ({
        value,
        itemStyle: { color: index === currentHour ? '#b53a2d' : index >= 6 && index <= 22 ? '#24315e' : '#b9b09e' },
      })),
      type: 'bar', barWidth: '65%',
    }],
  };

  const metrics = [
    { key: 'articles', label: t('dashboard:articles'), value: stats.articles, icon: <FileTextOutlined />, tone: 'indigo' },
    { key: 'categories', label: t('dashboard:categories'), value: stats.cates, icon: <FolderOutlined />, tone: 'ochre' },
    { key: 'tags', label: t('dashboard:tags'), value: stats.tags, icon: <TagsOutlined />, tone: 'green' },
    { key: 'views', label: t('dashboard:todayViews'), value: visitorStats.todayViews || 0, icon: <EyeOutlined />, tone: 'red' },
    { key: 'new-ip', label: t('dashboard:newIp'), value: visitorStats.todayNewIp || 0, icon: <UserSwitchOutlined />, tone: 'green' },
    { key: 'returning-ip', label: t('dashboard:returningIp'), value: visitorStats.todayOldIp || 0, icon: <TeamOutlined />, tone: 'indigo' },
  ];

  if (loading) return <div className="dashboard-loading"><Spin size="large" /></div>;

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero">
        <div className="dashboard-hero-content">
          <span className="dashboard-kicker">OVERVIEW / 今日概览</span>
          <h2>{t('dashboard:welcome')}</h2>
          <p>
            {t('dashboard:summary', { articles: stats.articles, categories: stats.cates, tags: stats.tags })}
          </p>
        </div>
      </section>

      <section className="dashboard-metrics" aria-label={t('dashboard:welcome')}>
        {metrics.map((metric) => (
          <Card key={metric.key} className={`dashboard-card dashboard-metric is-${metric.tone}`}>
            <span className="dashboard-metric-icon" aria-hidden="true">{metric.icon}</span>
            <Statistic title={metric.label} value={metric.value} />
          </Card>
        ))}
      </section>

      <section className="dashboard-grid">
          <Card className="dashboard-card dashboard-panel" title={t('dashboard:trendChart')}>
            <ReactECharts option={lineOption} style={{ height: 220 }} />
          </Card>

          <Card className="dashboard-card"
            title={<span><EyeOutlined style={{ marginRight: 6 }} />{t('dashboard:viewRanking')}</span>}
            extra={
              <Segmented
                value={viewRange}
                onChange={(value) => setViewRange(value as string)}
                options={[
                  { value: 'day', label: t('dashboard:today') },
                  { value: 'week', label: t('dashboard:thisWeek') },
                  { value: 'month', label: t('dashboard:thisMonth') },
                  { value: 'all', label: t('common:all') },
                ]}
                size="small"
              />
            }
            styles={{ body: { height: 260, padding: '8px 16px', overflow: 'hidden' } }}
          >
            {viewRank.length === 0 ? (
              <div className="dashboard-empty">{t('dashboard:noViewData')}</div>
            ) : (
              <div className="dashboard-rank-list">
                {viewRank.map((item: any, index: number) => (
                  <div key={item.id} className={`dashboard-rank-row${index < 3 ? ' is-top' : ''}`}>
                    <span className="dashboard-rank-number">{String(index + 1).padStart(2, '0')}</span>
                    <div className="dashboard-rank-copy">
                      <strong>{item.title}</strong>
                      {item.cate_name && <small>{item.cate_name}</small>}
                    </div>
                    <div className="dashboard-rank-value">
                      <EyeOutlined />
                      <span>{item.views}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="dashboard-card dashboard-panel" title={<span><ClockCircleOutlined style={{ marginRight: 6 }} />{t('dashboard:hourlyAnalysis')}</span>}>
            <ReactECharts option={hourlyOption} style={{ height: 200 }} />
            <div className="dashboard-legend">
              <span><i className="is-active" /> {t('dashboard:activeHour')}</span>
              <span><i className="is-quiet" /> {t('dashboard:quietHour')}</span>
              <span><i className="is-current" /> {t('dashboard:currentHour')}</span>
            </div>
          </Card>

          <Card className="dashboard-card dashboard-panel" title={t('dashboard:categoryDist')}>
            <ReactECharts option={pieOption} style={{ height: 230 }} />
          </Card>

          <Card className="dashboard-card dashboard-panel" title={t('dashboard:tagRanking')}>
            <ReactECharts option={barOption} style={{ height: 230 }} />
          </Card>

          <Card className="dashboard-card dashboard-panel" title={t('dashboard:recentArticles')} styles={{ body: { height: 270, overflow: 'auto' } }}>
            {recentArticles.length === 0 && <p style={{ color: '#aaa2ad', fontWeight: 800 }}>{t('common:noContent')}</p>}
            {recentArticles.map((article: any) => (
              <div key={article.id} className="recent-row">
                <span className="recent-date">{article.create_time ? dayjs(Number(article.create_time)).format('MM-DD') : ''}</span>
                <span className="recent-title">{article.title}</span>
                <span className="recent-cate">{(article.cateList?.[0] as any)?.name || '-'}</span>
              </div>
            ))}
          </Card>
      </section>
    </div>
  );
}
