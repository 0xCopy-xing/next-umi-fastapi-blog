export type SocialPlatform = {
  key: string;
  label: string;
  icon: string;
  aliases: string[];
};

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { key: 'xiaohongshu', label: '小红书', icon: '/icons/social/xiaohongshu.svg', aliases: ['xiaohongshu', 'xhs', 'redbook', '小红书'] },
  { key: 'douyin', label: '抖音', icon: '/icons/social/douyin.svg', aliases: ['douyin', 'tiktok', '抖音'] },
  { key: 'bilibili', label: '哔哩哔哩', icon: '/icons/social/bilibili.svg', aliases: ['bilibili', 'b23.tv', '哔哩哔哩', 'b站'] },
  { key: 'x', label: '推特（X）', icon: '/icons/social/x.svg', aliases: ['twitter', 'x.com', '推特', 'x'] },
  { key: 'pixiv', label: 'pixiv', icon: '/icons/social/pixiv.svg', aliases: ['pixiv'] },
  { key: 'instagram', label: 'Instagram', icon: '/icons/social/instagram.svg', aliases: ['instagram', 'insta', 'ig'] },
  { key: 'discord', label: 'Discord', icon: '/icons/social/discord.svg', aliases: ['discord'] },
  { key: 'telegram', label: 'Telegram', icon: '/icons/social/telegram.svg', aliases: ['telegram', 't.me'] },
  { key: 'linkedin', label: '领英', icon: '/icons/social/linkedin.svg', aliases: ['linkedin', '领英'] },
  { key: 'facebook', label: 'Facebook', icon: '/icons/social/facebook.svg', aliases: ['facebook', 'fb'] },
  { key: 'whatsapp', label: 'Whatsapp', icon: '/icons/social/whatsapp.svg', aliases: ['whatsapp', 'wa.me'] },
  { key: 'threads', label: 'threads', icon: '/icons/social/threads.svg', aliases: ['threads'] },
];

export const CUSTOM_PLATFORM = {
  key: 'custom',
  label: '自定义',
  icon: '/icons/social/custom.svg',
};

export const getSocialPlatform = (key?: string) => (
  SOCIAL_PLATFORMS.find((platform) => platform.key === key)
);

export const detectSocialPlatform = (source = '') => {
  const normalized = source.toLowerCase();
  return SOCIAL_PLATFORMS.find((platform) =>
    platform.aliases.some((alias) => normalized.includes(alias.toLowerCase()))
  );
};
