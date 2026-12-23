type Props = {
  failedNames: string[];
  onRetry: () => void;
};

// 読み込みに失敗したとき「0件」「0円」と見分けがつくよう、状態をはっきり表示する
export default function LoadStatusPanel({ failedNames, onRetry }: Props) {
  if (failedNames.length === 0) {
    return (
      <p role="status" className="py-16 text-center text-sm text-slate-500">
        読み込み中...
      </p>
    );
  }

  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
      <p className="font-semibold text-red-700">
        {failedNames.join("・")}のデータを読み込めませんでした
      </p>
      <p className="mt-2 text-sm text-red-700">
        登録したデータが消えたわけではありません。通信状態を確認して、もう一度お試しください。
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
      >
        もう一度読み込む
      </button>
    </div>
  );
}
