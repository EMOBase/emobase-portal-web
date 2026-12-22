export type OnConfirm = (
  file: File,
  trackName: string,
  category?: string,
  selectInDefaultSession?: boolean,
  textIndex?: boolean,
) => void;

export type OnBatchConfirm = (bundleFile: File) => void;
