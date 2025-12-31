export type NtaSource = {
  title: string;
  url: string;
  keywords: string[]; // このキーワードで候補を絞る（最短MVP）
};

export const NTA_SOURCES: NtaSource[] = [
  {
    title: "所得税（確定申告）",
    url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/shoto.htm",
    keywords: ["所得税", "確定申告", "年末調整", "副業", "給与", "医療費控除"],
  },
  {
    title: "消費税",
    url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/shohi.htm",
    keywords: ["消費税", "インボイス", "課税事業者", "免税", "簡易課税"],
  },
  {
    title: "源泉所得税",
    url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/gensen.htm",
    keywords: ["源泉", "源泉徴収", "給与", "報酬", "外注", "士業", "支払調書"],
  },
  {
    title: "年末調整",
    url: "https://www.nta.go.jp/users/gensen/nencho/index.htm",
    keywords: ["年末調整", "扶養控除", "保険料控除", "住宅ローン控除"],
  },
  {
    title: "相続税",
    url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/sozoku/sozoku.htm",
    keywords: ["相続", "相続税", "遺産", "相続放棄", "基礎控除"],
  },
  {
    title: "贈与税",
    url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/zoyo/zoyo.htm",
    keywords: ["贈与", "贈与税", "暦年課税", "相続時精算課税"],
  },
  {
    title: "法人税",
    url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/hojin.htm",
    keywords: ["法人税", "決算", "損金", "交際費", "役員報酬"],
  },
  {
    title: "住民税（参考）",
    url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2240.htm",
    keywords: ["住民税", "申告不要", "副業", "会社にバレる"],
  },
];
