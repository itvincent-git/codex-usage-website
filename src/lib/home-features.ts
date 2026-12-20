import type { Lang } from './site';

// Group only on the homepage. Token and cost guides keep their own URLs.
export const featurePairs = [
  { tone: '#f6f7ff', items: ['quota-consumption', 'usage-tracking'] },
  { tone: '#eafbf5', items: ['quota-monitoring', 'screen-edge'] },
] as const;
export const detailStories = ['session-analysis', 'account-management'] as const;
export const homeOrder = [...featurePairs.flatMap(pair => pair.items), ...detailStories];
export type HomeFeature = typeof homeOrder[number];

type HomeFeatures = {
  names: Record<HomeFeature, string>;
  descriptions: Record<typeof featurePairs[number]['items'][number], string>;
  quota: { estimate: string; overview: string; model: string; project: string; session: string };
  switchTitle: string;
  setup: string;
  instructions: string;
  today: string;
  used: string;
};

export const homeFeatures: Record<Lang, HomeFeatures> = {
  zh: {
    names: {
      'quota-consumption': '额度消耗分析', 'usage-tracking': 'Token 与费用统计',
      'quota-monitoring': '5 小时及每周额度监控', 'screen-edge': 'Screen Edge 屏幕边缘悬浮窗',
      'session-analysis': 'Session 详情', 'account-management': '多账号管理与一键切换',
    },
    descriptions: {
      'quota-consumption': '按模型、项目和会话追踪额度消耗。根据本地日志中的额度快照，估算每项工作用掉的比例。',
      'usage-tracking': '对比输入、缓存和输出 Token，按模型价格估算费用，找出成本最高的项目。',
      'quota-monitoring': '分别查看 5 小时和每周的剩余额度与重置倒计时，提前安排下一段工作。',
      'screen-edge': '鼠标靠近屏幕边缘，浮窗就会展开，显示剩余额度、重置时间和今日用量。移开后自动收起。',
    },
    quota: { estimate: '预估消耗', overview: '概览', model: '模型', project: '项目', session: '会话' },
    switchTitle: '对比剩余额度，一键切换账号。',
    setup: '如何开启贴边浮窗', instructions: '在 macOS 或 Windows 上打开「设置 → 贴边浮窗」，开启「显示贴边浮窗」，再选择屏幕边缘和显示器。',
    today: '今日用量', used: '5 小时预估消耗',
  },
  'zh-tw': {
    names: {
      'quota-consumption': '額度消耗分析', 'usage-tracking': 'Token 與費用統計',
      'quota-monitoring': '5 小時與每週額度監控', 'screen-edge': 'Screen Edge 螢幕邊緣浮窗',
      'session-analysis': '工作階段詳情', 'account-management': '多帳號管理與一鍵切換',
    },
    descriptions: {
      'quota-consumption': '按模型、專案與工作階段追蹤額度消耗。根據本機記錄中的額度快照，估算每項工作用掉的比例。',
      'usage-tracking': '比較輸入、快取與輸出 Token，依模型價格估算費用，找出成本最高的專案。',
      'quota-monitoring': '分別查看 5 小時和每週的剩餘額度與重設倒數，提前安排下一項工作。',
      'screen-edge': '將滑鼠移到螢幕邊緣，浮窗就會展開，顯示剩餘額度、重設時間與今日用量。移開後自動收起。',
    },
    quota: { estimate: '預估消耗', overview: '概覽', model: '模型', project: '專案', session: '工作階段' },
    switchTitle: '比較剩餘額度，一鍵切換帳號。',
    setup: '如何開啟貼邊浮窗', instructions: '在 macOS 或 Windows 開啟「設定 → 貼邊浮窗」，開啟浮窗後選擇螢幕邊緣與顯示器。',
    today: '今日用量', used: '5 小時預估消耗',
  },
  en: {
    names: {
      'quota-consumption': 'Quota usage analysis', 'usage-tracking': 'Tokens and costs',
      'quota-monitoring': '5-hour and weekly limits', 'screen-edge': 'Screen Edge',
      'session-analysis': 'Session details', 'account-management': 'One-click account switching',
    },
    descriptions: {
      'quota-consumption': 'See which models, projects and sessions use your quota. Estimates come from quota snapshots in local logs.',
      'usage-tracking': 'Compare input, cached and output tokens. See estimated costs based on model pricing and find your most expensive projects.',
      'quota-monitoring': 'Check how much quota remains in each window and when each limit resets before starting your next task.',
      'screen-edge': 'Move your pointer to the screen edge to see remaining quota, reset times and today’s usage. Move away to tuck the panel back in.',
    },
    quota: { estimate: 'Estimated usage', overview: 'Overview', model: 'Model', project: 'Project', session: 'Session' },
    switchTitle: 'Compare quotas and switch accounts in one click.',
    setup: 'Enable Screen Edge', instructions: 'On macOS or Windows, open Settings → Screen Edge. Turn on Show Screen Edge, then choose an edge and a display.',
    today: 'Today', used: 'Est. 5-hour use',
  },
  de: {
    names: {
      'quota-consumption': 'Kontingentverbrauch', 'usage-tracking': 'Token und Kosten',
      'quota-monitoring': '5-Stunden- und Wochenlimit', 'screen-edge': 'Screen Edge',
      'session-analysis': 'Sitzungsdetails', 'account-management': 'Mehrere Konten verwalten',
    },
    descriptions: {
      'quota-consumption': 'Vergleiche den Verbrauch nach Modell, Projekt und Sitzung. Die Schätzungen basieren auf Kontingentständen aus lokalen Protokollen.',
      'usage-tracking': 'Vergleiche Eingabe-, Cache- und Ausgabe-Token. Die Modellpreise zeigen, welche Projekte voraussichtlich am meisten kosten.',
      'quota-monitoring': 'Prüfe vor der nächsten Aufgabe, wie viel Kontingent in beiden Zeitfenstern bleibt und wann jedes Limit zurückgesetzt wird.',
      'screen-edge': 'Bewege den Zeiger zum Bildschirmrand, um Restkontingent, Rücksetzzeiten und Tagesverbrauch zu sehen. Beim Wegbewegen schließt sich das Fenster.',
    },
    quota: { estimate: 'Verbrauch (ca.)', overview: 'Übersicht', model: 'Modell', project: 'Projekt', session: 'Sitzung' },
    switchTitle: 'Kontingente vergleichen und mit einem Klick wechseln.',
    setup: 'Screen Edge aktivieren', instructions: 'Öffne unter macOS oder Windows Einstellungen → Bildschirmrand. Aktiviere „Am Bildschirmrand anzeigen“ und wähle Bildschirmrand und Monitor.',
    today: 'Heute', used: '5 Std. geschätzt',
  },
  ja: {
    names: {
      'quota-consumption': '利用枠の消費分析', 'usage-tracking': 'トークンと費用の集計',
      'quota-monitoring': '5 時間枠と週間枠の確認', 'screen-edge': 'Screen Edge 画面端パネル',
      'session-analysis': 'セッションの詳細', 'account-management': '複数アカウントの管理と切り替え',
    },
    descriptions: {
      'quota-consumption': 'ローカルログの利用枠の記録から、モデル、プロジェクト、セッションごとの消費率を推定します。',
      'usage-tracking': '入力、キャッシュ、出力トークンを比較。モデルの料金に基づく推定費用から、コストの高いプロジェクトを確認できます。',
      'quota-monitoring': '次の作業に入る前に、5 時間枠と週間枠それぞれの残量とリセットまでの時間を確認できます。',
      'screen-edge': '画面端にポインタを移動すると、残り枠、リセット時刻、今日の使用量が表示されます。離すと自動で閉じます。',
    },
    quota: { estimate: '推定消費量', overview: '概要', model: 'モデル', project: 'プロジェクト', session: 'セッション' },
    switchTitle: '残り枠を比べて、ワンクリックで切り替え。',
    setup: 'Screen Edge を有効にする', instructions: 'macOS または Windows で「設定 → 画面端のフロート表示」を開き、「画面端に表示」をオンにして、ディスプレイと表示位置を選びます。',
    today: '今日の使用量', used: '5 時間の推定消費',
  },
  ko: {
    names: {
      'quota-consumption': '한도 소모 분석', 'usage-tracking': '토큰 및 비용 통계',
      'quota-monitoring': '5시간 및 주간 한도 확인', 'screen-edge': 'Screen Edge 화면 가장자리 패널',
      'session-analysis': '세션 상세', 'account-management': '여러 계정 관리 및 전환',
    },
    descriptions: {
      'quota-consumption': '로컬 로그에 기록된 한도 스냅샷을 바탕으로 모델, 프로젝트, 세션별 한도 소모율을 추정합니다.',
      'usage-tracking': '입력, 캐시, 출력 토큰을 비교하세요. 모델 가격으로 비용을 추정해 가장 비용이 큰 프로젝트를 찾을 수 있습니다.',
      'quota-monitoring': '다음 작업을 시작하기 전에 5시간 및 주간 한도가 각각 얼마나 남았는지, 언제 초기화되는지 확인하세요.',
      'screen-edge': '포인터를 화면 가장자리로 옮겨 남은 한도, 초기화 시각과 오늘 사용량을 확인하세요. 포인터를 옮기면 패널이 자동으로 닫힙니다.',
    },
    quota: { estimate: '예상 소모량', overview: '개요', model: '모델', project: '프로젝트', session: '세션' },
    switchTitle: '남은 한도를 비교하고 클릭 한 번으로 계정을 전환하세요.',
    setup: 'Screen Edge 켜기', instructions: 'macOS 또는 Windows에서 설정 → 화면 가장자리로 이동해 ‘화면 가장자리에 표시’를 켜고 모니터와 표시 위치를 선택하세요.',
    today: '오늘 사용량', used: '5시간 예상 소모',
  },
};
