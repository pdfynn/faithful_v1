export type Tag = {
  name: string;
  hue: number;
};

export type PrayerUpdate = {
  date: string;
  text: string;
};

export type Prayer = {
  id: string;
  date: string;
  tags: Tag[];
  title: string;
  preview: string;
  body: string;
  favorite: boolean;
  answered: boolean;
  answeredAfter?: string;
  updates: PrayerUpdate[];
};
