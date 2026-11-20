// Blog topics. Kept free of server imports so client components can use the labels.
export const blogTopics = ["toptanci-siparis", "otomasyon", "yapay-zeka"] as const;

export type BlogTopic = (typeof blogTopics)[number];

export const topicLabels: Record<BlogTopic, string> = {
  "toptanci-siparis": "Toptancı ve Sipariş",
  otomasyon: "Otomasyon",
  "yapay-zeka": "Yapay Zekâ",
};

export function isBlogTopic(value: string): value is BlogTopic {
  return (blogTopics as readonly string[]).includes(value);
}
