'use strict';
/* EasyBudget — il budget facile.
   Sorgente TypeScript della madre madre 26 dicembre, decisioni 23 dicembre (onboarding
   6 step, Dashboard tre numeri veri, domanda a ogni ciclo, bonus fuori
   dal calcolo mensile, Stipendio con donut e quattro sezioni, Obiettivi,
   Impostazioni con backup export/import, Nella vita succede, un solo
   Bonifico fatto, lingua Italiano/English, tema).
   app.js è la stessa logica in vanilla JS, quella caricata da index.html
   senza build; questo file è la sorgente tipizzata equivalente.
   Se modifichi uno dei due, riporta la modifica anche nell'altro
   (oppure ricompila: tsc app.ts --target es2020 --lib dom,es2020). */

type Lang = 'it' | 'en';
type Profile = 'single' | 'coppia' | 'famiglia';
interface Pct { fun: number; pac: number; emergency: number }
interface Mandatory { id: string; label: string; amount: number }
interface Goal {
  id: string; name: string; target: number; saved: number;
  date: string | null; createdAt: number;
}
interface CycleEntry {
  key: string; salary: number; fixed: number; saved: number; fun: number;
  bonifico: boolean; skipped?: boolean;
  bonus?: number; bonusToGoal?: boolean;
}
interface BudgetState {
  salary: number; payday: number; salaryDate: string | null;
  salaryConfirmedPeriod: string | null;
  onboarded: boolean; profile: Profile | null; flowVersion: number;
  cycles: CycleEntry[]; mandatory: Mandatory[]; pct: Pct;
  goal: { name: string; target: number; saved: number; date: string | null };
  goals: Goal[]; primaryGoalId: string | null; lang: Lang;
  currency: string; numberFormat: string; paydayReminder: boolean;
  cycleAdjust: { period: string; amount: number } | null;
  accounts: { fun: string; pac: string; emergency: string };
  transfersDone: { fun: boolean; pac: boolean; emergency: boolean };
  transfersPeriod: string;
  checkin: { balance: number | null; date: string | null };
  goalSort: string;
}
interface Period {
  start: Date; next: Date; end: Date; daysTotal: number; daysLeft: number;
  anchorDay: number; key: string;
}
interface Calc {
  beniPrimari: number; rest: number; amounts: Pct; savedMonthly: number;
  adjust: number; savedEff: number; funEff: number; pacEff: number;
  emergEff: number; savingsRate: number;
  perWeek: number; fixedPct: number; period: Period;
}
interface ObExpense { label: string; amount: string; custom: boolean }
interface ObDraft {
  step: number; profile: Profile | null; amount: string; salaryDate: string;
  expenses: ObExpense[]; addName: string; addAmount: string;
  goalName: string; goalTarget: string; goalDate: string; goalSaved: string;
  saveShare: number; shareTouched: boolean; pacRatio: number; error: string;
}
interface ObDerived {
  obAmount: number; obFixed: number; obRest: number; pacPct: number;
  emergPct: number; obPac: number; obEmerg: number; obSaved: number; obFun: number;
}
interface DonutSlice { key: string; label: string; value: number; color: string }
interface UiState {
  view: string; ob: ObDraft;
  lessOpen: boolean; lessAmount: string; lessError: string;
  cycleAmount: string | null; cycleBonus: string; cycleBonusGoal: boolean;
  cycleError: string; settingsMsg: string; settingsError: string;
  imprevistoOpen: boolean; imprevistoAmount: string; imprevistoError: string;
  openGoalId: string | null; confirmRemoveGoalId: string | null;
  newGoal: { name: string; target: string; date: string }; newGoalError: string;
  addFixed: { name: string; amount: string }; addFixedError: string;
  settingsConfirm: string | null; donutSel: string | null;
  rawFocus: { fid: string; value: string } | null;
  autofocus: boolean; focusFid: string | null; noFocusRestore: boolean;
  lastRenderKey: string | null;
  splash: string; welcome: string; welcomeMonthly: boolean;
  salaryDismissed: string | null; showAllHistory: boolean;
  supportCategory: string; supportText: string; supportMsg: string; supportError: string;
}

/* ------------------------------------------------------------------ */
/* Lingua: solo queste stringhe sono tradotte, il resto è italiano     */
/* fisso come nella madre. I nomi scritti dall'utente non si toccano.  */
/* ------------------------------------------------------------------ */
const STRINGS: Record<Lang, Record<string, string>> = {
  it: {
    stipendio: 'Stipendio', obiettivi: 'Obiettivi', impostazioni: 'Impostazioni',
    heroKicker: 'Metti da parte, prima di spendere',
    risparmio: 'Risparmio', emergenza: 'Emergenza', contoEmergenza: 'Conto emergenza',
    svaghi: 'Svaghi', beniPrimari: 'Beni primari', spesePrimarie: 'Spese primarie',
    delloStipendio: 'dello stipendio',
    settimana: 'settimana', mettiDaParte: 'Metti da parte',
    giaCoperte: 'già coperte', pianoRegge: 'Il piano regge fino al prossimo stipendio',
    giornoDiPaga: 'Giorno di paga il', prossimoStipendio: 'prossimo stipendio il',
    quantoArrivato: 'Quanto hai ricevuto questo mese?',
    usaQuestoStipendio: 'Usa questo stipendio', eUguale: 'È uguale',
    bonusLabel: 'Bonus o tredicesima (€, facoltativo)',
    bonusObiettivo: 'Metti il bonus nell\'obiettivo principale',
    fineCiclo: 'Fine mese', serieGentile: 'serie gentile',
    importaDati: 'Importa un backup (JSON)',
    bonificoFatto: 'Bonifico fatto', meseDiFila: 'mese di fila', mesiDiFila: 'mesi di fila',
    questoMeseMeno: 'Questo mese meno', saltaQuestoMese: 'Salta questo mese',
    tuttiObiettivi: 'Tutti gli obiettivi →',
    nellaVita: 'Nella vita succede', imprevisto: 'Imprevisto',
    loStipendio: 'Lo stipendio',
    quattroSezioni: 'Le quattro sezioni',
    perCosa: 'Per cosa metti da parte',
    nuovoObiettivo: 'Nuovo obiettivo', aggiungiObiettivo: '+ Aggiungi obiettivo',
    chiSei: 'Chi sei', lingua: 'Lingua',
    primoAccessoDati: 'Primo accesso e dati',
    rifaiPrimo: 'Rifai il primo accesso',
    cancellaTutto: 'Cancella tutto e riparti da zero',
    esportaDati: 'Esporta un backup (JSON)',
    principale: 'Principale · riceve il bonifico',
    rendiPrincipale: 'Rendi principale',
    completato: 'Completato 🎉',
    perfetto: 'Perfetto 🎉', pianoPronto: 'Il tuo piano è pronto.',
    pianoProntoMese: 'Mese scorso salvato nello storico: il piano è ricalcolato su questo mese.',
    vaiDashboard: 'Vai alla Dashboard',
    meseScorso: 'Il mese scorso', nuovoCiclo: 'Inizia il nuovo ciclo',
    nonAncoraArrivato: 'Non è ancora arrivato',
    bonusFuori: 'Bonus fuori calcolo', mettiBonusSu: "Se c'è un bonus, mettilo su",
    storicoMesi: 'Storico dei mesi', totaleMesso: 'Totale messo da parte',
    meseSaltato: 'Mese saltato', nonRegistrato: 'Bonifico non registrato',
    mostraTutti: 'Mostra tutti i mesi', mostraMeno: 'Mostra meno', esito: 'Esito',
    oggiGiornoDiPaga: 'Oggi è il giorno di paga',
  },
  en: {
    stipendio: 'Salary', obiettivi: 'Goals', impostazioni: 'Settings',
    heroKicker: 'Set aside before you spend',
    risparmio: 'Savings', emergenza: 'Emergency', contoEmergenza: 'Emergency account',
    svaghi: 'Fun', beniPrimari: 'Essentials', spesePrimarie: 'Essential expenses',
    delloStipendio: 'of your salary',
    settimana: 'week', mettiDaParte: 'Set aside',
    giaCoperte: 'already covered', pianoRegge: 'The plan holds until your next salary',
    giornoDiPaga: 'Payday on', prossimoStipendio: 'next salary on',
    quantoArrivato: 'How much did you receive this month?',
    usaQuestoStipendio: 'Use this salary', eUguale: 'Same as usual',
    bonusLabel: 'Bonus or extra month (€, optional)',
    bonusObiettivo: 'Put the bonus into the main goal',
    fineCiclo: 'Month end', serieGentile: 'gentle streak',
    importaDati: 'Import a backup (JSON)',
    bonificoFatto: 'Transfer done', meseDiFila: 'month in a row', mesiDiFila: 'months in a row',
    questoMeseMeno: 'Less this month', saltaQuestoMese: 'Skip this month',
    tuttiObiettivi: 'All goals →',
    nellaVita: 'Life happens', imprevisto: 'Unexpected expense',
    loStipendio: 'Your salary',
    quattroSezioni: 'The four sections',
    perCosa: 'What are you saving for',
    nuovoObiettivo: 'New goal', aggiungiObiettivo: '+ Add goal',
    chiSei: 'Who are you', lingua: 'Language',
    primoAccessoDati: 'First setup and data',
    rifaiPrimo: 'Redo the first setup',
    cancellaTutto: 'Delete everything and start over',
    esportaDati: 'Export your data (JSON)',
    principale: 'Main goal · receives the transfer',
    rendiPrincipale: 'Make it the main goal',
    completato: 'Completed 🎉',
    perfetto: 'Perfect 🎉', pianoPronto: 'Your plan is ready.',
    pianoProntoMese: 'Last month is saved in your history: the plan is recalculated for this month.',
    vaiDashboard: 'Go to Dashboard',
    meseScorso: 'Last month', nuovoCiclo: 'Start the new cycle',
    nonAncoraArrivato: 'It has not arrived yet',
    bonusFuori: 'Bonus outside the calculation', mettiBonusSu: 'If there is a bonus, put it towards',
    storicoMesi: 'Monthly history', totaleMesso: 'Total set aside',
    meseSaltato: 'Skipped month', nonRegistrato: 'Transfer not recorded',
    mostraTutti: 'Show all months', mostraMeno: 'Show fewer', esito: 'Outcome',
    oggiGiornoDiPaga: 'Today is payday',
  },
};
const LOCALES: Record<Lang, string> = { it: 'it-IT', en: 'en-GB' };

const APP_VERSION = '0.9.0 · prototipo';
// Solo euro: EasyBudget è pensato per l'Italia, nessuna scelta di valuta.
const CURRENCY_SYMBOL = '€';
// Impostazioni complete: pratico, tecnico/dati e legale, italiano e inglese.
const SETTINGS_STRINGS: Record<Lang, Record<string, string>> = {
  it: {
    practical: "Pratico",
    profilePlan: "Profilo e piano",
    lastSalary: "Ultimo stipendio ricevuto",
    lastSalaryHelp: "Da questa data parte il ciclo mensile e si calcola il prossimo giorno di paga.",
    editExpenses: "Modifica spese primarie e percentuali",
    editGoal: "Modifica obiettivo",
    appearanceLanguage: "Aspetto e lingua",
    theme: "Tema",
    light: "Chiaro",
    dark: "Scuro",
    system: "Sistema",
    numberFormat: "Formato numeri",
    auto: "Auto",
    reminders: "Promemoria",
    paydayReminder: "Promemoria il giorno di paga",
    paydayReminderHelp: "Solo quel giorno, quando apri EasyBudget. Niente messaggi negli altri giorni.",
    notificationGranted: "Notifiche del browser attive per il giorno di paga.",
    notificationDenied: "Notifiche del browser bloccate: resta il promemoria dentro l'app.",
    notificationDefault: "Attivando il promemoria, il browser può chiedere il permesso per le notifiche.",
    notificationUnavailable: "Notifiche del browser non disponibili qui: resta il promemoria dentro l'app.",
    technical: "Tecnico e dati",
    accountNone: "Account: nessuno. Non c'è un account da eliminare; puoi cancellare tutti i dati locali qui sotto.",
    importBackup: "Importa backup (JSON)",
    supportVersion: "Supporto e versione",
    version: "Versione",
    reportProblem: "Segnala un problema",
    reportHelp: "Prepara un testo da inviare a chi ti ha dato EasyBudget. Nessun dato viene inviato automaticamente e i tuoi importi non vengono inclusi.",
    reportCategory: "Tipo di segnalazione",
    categoryBug: "Problema tecnico",
    categoryIdea: "Idea o miglioramento",
    categoryOther: "Altro",
    reportDescription: "Descrivi cosa è successo",
    reportPlaceholder: "Es. Ho toccato Bonifico fatto e il numero non è cambiato…",
    downloadReport: "Scarica segnalazione",
    copyReport: "Copia testo",
    reportReady: "Segnalazione scaricata: puoi inviarla a chi ti ha dato EasyBudget.",
    reportCopied: "Testo copiato: incollalo dove vuoi inviarlo.",
    reportError: "Scrivi prima una breve descrizione del problema.",
    legal: "Legale",
    legalIntro: "Le informazioni essenziali su dati, uso dell'app e limiti del servizio.",
    privacy: "Privacy",
    terms: "Termini di utilizzo",
    cookies: "Cookie e memoria locale",
    dataDeletion: "Dati, export e cancellazione",
    financialDisclaimer: "Avviso finanziario",
    ownerContact: "Titolare e contatti",
    legalUpdated: "Testi aggiornati il 26 dicembre 2026 per questa versione senza login.",
    privacyBody:
      "EasyBudget non richiede account né login. Stipendio, spese, obiettivi, storico e preferenze sono salvati nella memoria locale del browser su questo dispositivo e i nuovi dati non vengono salvati sul server. Se esiste una vecchia copia di migrazione sul servizio che ospita l'app, viene letta una volta all'apertura e poi svuotata appena i dati sono sul dispositivo.\n\nEasyBudget non aggiunge pubblicità, profilazione o strumenti di analytics. Per funzionare, la pagina può comunque contattare il servizio che la ospita e Google Fonts per i caratteri: quei fornitori possono trattare dati tecnici come indirizzo IP e tipo di browser secondo le loro informative.\n\nLa segnalazione di un problema viene preparata sul dispositivo e non viene inviata automaticamente: decidi tu se condividerla e con chi.",
    termsBody:
      "EasyBudget è uno strumento gratuito di organizzazione personale del budget, attualmente in versione prototipo. Non è collegato alla tua banca e non esegue bonifici o pagamenti: il trasferimento lo fai tu, se vuoi, dalla tua banca.\n\nSei responsabile dei numeri inseriti e delle decisioni prese. Controlla sempre importi e scadenze prima di agire e conserva un backup: cancellando i dati del browser senza backup, il piano locale può andare perso. Il servizio può cambiare o non essere disponibile.",
    cookiesBody:
      "EasyBudget non aggiunge cookie pubblicitari o di profilazione. Usa la memoria locale del browser per conservare piano, tema e promemoria: è necessaria perché l'app ricordi i tuoi dati senza login.\n\nPuoi cancellare questi dati dalle Impostazioni o dalle impostazioni del browser. Senza backup JSON, la cancellazione non è reversibile.",
    dataBody:
      "Puoi correggere i dati nelle sezioni dell'app, esportarli in un file JSON, importare un backup e cancellare tutto dalle Impostazioni.\n\nLa cancellazione riguarda i dati locali; l'eventuale vecchia copia di migrazione sul server viene svuotata all'apertura, come spiegato in Privacy. Non esiste un account EasyBudget da eliminare. Se in futuro verrà introdotto un account, in questa sezione dovrà esserci anche la cancellazione dell'account dall'app.",
    disclaimerBody:
      "EasyBudget aiuta a organizzare uno stipendio, ma non fornisce consulenza finanziaria, fiscale, legale o di investimento e non garantisce risparmi o rendimenti.\n\nRisparmio e investimenti comportano scelte e rischi personali: per decisioni importanti valuta un professionista qualificato.",
    ownerBody:
      "Per questa versione di prova, privacy e supporto passano dal canale da cui hai ricevuto EasyBudget. La segnalazione preparata qui resta sul dispositivo finché non la condividi tu.\n\nPrima di una pubblicazione pubblica o a pagamento vanno indicati in modo definitivo titolare, contatto privacy e indirizzo pubblico dell'informativa.",
  },
  en: {
    practical: "Practical",
    profilePlan: "Profile and plan",
    lastSalary: "Last salary received",
    lastSalaryHelp: "The monthly cycle starts from this date, and the next payday is calculated from it.",
    editExpenses: "Edit essential expenses and percentages",
    editGoal: "Edit goal",
    appearanceLanguage: "Appearance and language",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    numberFormat: "Number format",
    auto: "Auto",
    reminders: "Reminders",
    paydayReminder: "Payday reminder",
    paydayReminderHelp: "Only on that day, when you open EasyBudget. No messages on other days.",
    notificationGranted: "Browser notifications are active for payday.",
    notificationDenied: "Browser notifications are blocked: the in-app reminder still works.",
    notificationDefault: "When you turn this on, the browser may ask for notification permission.",
    notificationUnavailable: "Browser notifications are unavailable here: the in-app reminder still works.",
    technical: "Technical and data",
    accountNone: "Account: none. There is no account to delete; you can delete all local data below.",
    importBackup: "Import backup (JSON)",
    supportVersion: "Support and version",
    version: "Version",
    reportProblem: "Report a problem",
    reportHelp: "Prepare a message for whoever gave you EasyBudget. Nothing is sent automatically, and your amounts are not included.",
    reportCategory: "Report type",
    categoryBug: "Technical problem",
    categoryIdea: "Idea or improvement",
    categoryOther: "Other",
    reportDescription: "Describe what happened",
    reportPlaceholder: "E.g. I tapped Transfer done and the number did not change…",
    downloadReport: "Download report",
    copyReport: "Copy text",
    reportReady: "Report downloaded: you can send it to whoever gave you EasyBudget.",
    reportCopied: "Text copied: paste it wherever you want to send it.",
    reportError: "Write a short description of the problem first.",
    legal: "Legal",
    legalIntro: "The essentials about data, using the app, and the limits of the service.",
    privacy: "Privacy",
    terms: "Terms of use",
    cookies: "Cookies and local storage",
    dataDeletion: "Data, export and deletion",
    financialDisclaimer: "Financial notice",
    ownerContact: "Owner and contacts",
    legalUpdated: "Texts updated on 26 December 2026 for this no-login version.",
    privacyBody:
      "EasyBudget does not require an account or login. Salary, expenses, goals, history and preferences are stored in this device's local browser storage, and new data is not saved on the server. If an old migration copy exists with the hosting service, it is read once when the app opens and cleared as soon as the data is on the device.\n\nEasyBudget does not add advertising, profiling or analytics tools. To work, the page may still contact its hosting service and Google Fonts for typefaces: those providers may process technical data such as IP address and browser type under their own notices.\n\nA problem report is prepared on the device and is not sent automatically: you decide whether to share it, and with whom.",
    termsBody:
      "EasyBudget is a free personal budgeting tool and is currently a prototype. It is not connected to your bank and does not make transfers or payments: if you want to move money, you do it yourself through your bank.\n\nYou are responsible for the numbers you enter and the decisions you make. Always check amounts and dates before acting, and keep a backup: deleting browser data without one can erase the local plan. The service may change or be unavailable.",
    cookiesBody:
      "EasyBudget does not add advertising or profiling cookies. It uses local browser storage for your plan, theme and reminder: this is necessary for the app to remember your data without a login.\n\nYou can delete this data in Settings or in your browser settings. Without a JSON backup, deletion cannot be undone.",
    dataBody:
      "You can correct data in the app sections, export it as a JSON file, import a backup, and delete everything in Settings.\n\nDeletion covers the local data; any old migration copy on the server is cleared when the app opens, as explained under Privacy. There is no EasyBudget account to delete. If an account is introduced later, account deletion inside the app will also need to be available here.",
    disclaimerBody:
      "EasyBudget helps you organise a salary, but it does not provide financial, tax, legal or investment advice and does not guarantee savings or returns.\n\nSaving and investing involve personal choices and risks: consider a qualified professional for important decisions.",
    ownerBody:
      "For this test version, privacy and support go through the channel where you received EasyBudget. A report prepared here stays on the device until you share it.\n\nBefore any public or paid release, the owner, privacy contact and public privacy-policy address must be stated definitively.",
  },
};
function ss() { return SETTINGS_STRINGS[state.lang] || SETTINGS_STRINGS.it; }

/* ------------------------------------------------------------------ */
/* Stato                                                               */
/* ------------------------------------------------------------------ */
const DEFAULT_STATE: BudgetState = {
  salary: 2000,
  payday: 16,
  salaryDate: null,
  salaryConfirmedPeriod: null,
  onboarded: false,
  profile: null,
  flowVersion: 0,
  cycles: [],
  mandatory: [
    { id: 'm-affitto', label: 'Affitto', amount: 550 },
    { id: 'm-bollette', label: 'Bollette', amount: 120 },
    { id: 'm-alimentari', label: 'Alimentari', amount: 250 },
    { id: 'm-finanziamento', label: 'Finanziamento', amount: 103 },
  ],
  pct: { fun: 40, pac: 24, emergency: 36 },
  goal: { name: '', target: 0, saved: 0, date: null },
  goals: [],
  primaryGoalId: null,
  lang: 'it',
  currency: 'EUR',
  numberFormat: 'auto',
  paydayReminder: true,
  cycleAdjust: null,
  accounts: { fun: 'Conto svaghi', pac: 'PAC', emergency: 'Fondo emergenza' },
  transfersDone: { fun: false, pac: false, emergency: false },
  transfersPeriod: '',
  checkin: { balance: null, date: null },
  goalSort: 'creazione',
};

function cloneDefault(): BudgetState {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function finiteNum(v: unknown, fallback?: number | null): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : (fallback || 0);
}
function validISODate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const p = s.split('-').map(Number);
  const d = new Date(p[0], p[1] - 1, p[2]);
  return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
}
function validGoalMonth(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}
function uniqueId(prefix: string, used: Record<string, boolean>): string {
  let id = prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  while (used[id]) id += 'x';
  used[id] = true;
  return id;
}
function sanitizeState(s: any): BudgetState {
  const d = cloneDefault();
  if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
  s.salary = clamp(finiteNum(s.salary, d.salary), 0, 1000000);
  s.payday = clamp(Math.round(finiteNum(s.payday, 16)) || 16, 1, 31);
  s.salaryDate = validISODate(s.salaryDate) ? s.salaryDate : null;
  if (s.salaryDate) s.payday = Number(s.salaryDate.slice(8, 10));
  s.salaryConfirmedPeriod = validISODate(s.salaryConfirmedPeriod)
    ? s.salaryConfirmedPeriod : null;
  s.onboarded = s.onboarded === true;
  s.profile = ['single', 'coppia', 'famiglia'].includes(s.profile) ? s.profile : null;
  s.flowVersion = clamp(Math.round(finiteNum(s.flowVersion, 0)), 0, 4);
  s.lang = ['it', 'en'].includes(s.lang) ? s.lang : 'it'; // tedesco tolto: torna italiano
  s.currency = 'EUR'; // solo euro, vecchie valute tornano a EUR
  s.numberFormat = ['it', 'en'].includes(s.numberFormat) ? s.numberFormat : 'auto';
  s.paydayReminder = s.paydayReminder !== false;
  // Percentuali: intere, 0-100, somma sempre 100.
  const rawPct = (s.pct && typeof s.pct === 'object') ? s.pct : {};
  let pct = {
    fun: clamp(Math.round(finiteNum(rawPct.fun, 40)), 0, 100),
    pac: clamp(Math.round(finiteNum(rawPct.pac, 24)), 0, 100),
    emergency: clamp(Math.round(finiteNum(rawPct.emergency, 36)), 0, 100),
  };
  const pctSum = pct.fun + pct.pac + pct.emergency;
  if (pctSum === 0) pct = { fun: 40, pac: 24, emergency: 36 };
  else if (pctSum !== 100) {
    const scaled = ['fun', 'pac', 'emergency'].map((k) => pct[k] / pctSum * 100);
    pct = { fun: Math.floor(scaled[0]), pac: Math.floor(scaled[1]), emergency: Math.floor(scaled[2]) };
    let left = 100 - pct.fun - pct.pac - pct.emergency;
    const order = [0, 1, 2].sort((a, b) => (scaled[b] % 1) - (scaled[a] % 1));
    const keys = ['fun', 'pac', 'emergency'];
    for (let i = 0; left > 0; i += 1, left -= 1) pct[keys[order[i % 3]]] += 1;
  }
  s.pct = pct;
  const usedMand: Record<string, boolean> = {};
  s.mandatory = (Array.isArray(s.mandatory) ? s.mandatory : d.mandatory)
    .filter((m) => m && typeof m === 'object')
    .map((m) => {
      let id = typeof m.id === 'string' && m.id ? m.id : uniqueId('m-', usedMand);
      if (usedMand[id]) id = uniqueId('m-', usedMand); else usedMand[id] = true;
      return {
        id,
        label: String(m.label == null ? 'Spesa' : m.label).slice(0, 60),
        amount: clamp(finiteNum(m.amount, 0), 0, 1000000),
      };
    });
  const usedGoal: Record<string, boolean> = {};
  s.goals = (Array.isArray(s.goals) ? s.goals : [])
    .filter((g) => g && typeof g === 'object')
    .slice(0, 12)
    .map((g) => {
      let id = typeof g.id === 'string' && g.id ? g.id : uniqueId('g-', usedGoal);
      if (usedGoal[id]) id = uniqueId('g-', usedGoal); else usedGoal[id] = true;
      return {
        id,
        name: String(g.name == null ? '' : g.name).slice(0, 80),
        target: clamp(finiteNum(g.target, 0), 0, 10000000),
        saved: clamp(finiteNum(g.saved, 0), 0, 10000000),
        date: validGoalMonth(g.date) ? g.date : null,
        createdAt: finiteNum(g.createdAt, 0),
      };
    });
  const seenCycle: Record<string, boolean> = {};
  s.cycles = (Array.isArray(s.cycles) ? s.cycles : [])
    .filter((c) => c && typeof c === 'object' && validISODate(c.key) && !seenCycle[c.key] && (seenCycle[c.key] = true))
    .slice(0, 60)
    .map((c) => ({
      key: c.key,
      salary: clamp(finiteNum(c.salary, 0), 0, 1000000),
      fixed: clamp(finiteNum(c.fixed, 0), 0, 1000000),
      saved: clamp(finiteNum(c.saved, 0), 0, 10000000),
      fun: clamp(finiteNum(c.fun, 0), 0, 1000000),
      bonifico: c.bonifico === true,
      skipped: c.skipped === true && c.bonifico !== true,
      bonus: clamp(finiteNum(c.bonus, 0), 0, 1000000),
      bonusToGoal: c.bonusToGoal === true,
    }));
  s.cycleAdjust = (s.cycleAdjust && typeof s.cycleAdjust === 'object'
    && validISODate(s.cycleAdjust.period) && finiteNum(s.cycleAdjust.amount, 0) > 0)
    ? { period: s.cycleAdjust.period, amount: clamp(finiteNum(s.cycleAdjust.amount, 0), 0, 1000000) }
    : null;
  const acc = (s.accounts && typeof s.accounts === 'object') ? s.accounts : {};
  s.accounts = {
    fun: String(acc.fun == null ? d.accounts.fun : acc.fun).slice(0, 60),
    pac: String(acc.pac == null ? d.accounts.pac : acc.pac).slice(0, 60),
    emergency: String(acc.emergency == null ? d.accounts.emergency : acc.emergency).slice(0, 60),
  };
  const td = (s.transfersDone && typeof s.transfersDone === 'object') ? s.transfersDone : {};
  s.transfersDone = { fun: td.fun === true, pac: td.pac === true, emergency: td.emergency === true };
  s.transfersPeriod = typeof s.transfersPeriod === 'string' ? s.transfersPeriod : '';
  const ci = (s.checkin && typeof s.checkin === 'object') ? s.checkin : {};
  s.checkin = {
    balance: ci.balance == null ? null : finiteNum(ci.balance, 0),
    date: validISODate(ci.date) ? ci.date : null,
  };
  s.goalSort = 'scadenza';
  const oldGoal = (s.goal && typeof s.goal === 'object') ? s.goal : {};
  s.goal = {
    name: String(oldGoal.name == null ? '' : oldGoal.name).slice(0, 80),
    target: clamp(finiteNum(oldGoal.target, 0), 0, 10000000),
    saved: clamp(finiteNum(oldGoal.saved, 0), 0, 10000000),
    date: validGoalMonth(oldGoal.date) ? oldGoal.date : null,
  };
  return s;
}

function migrate(s: BudgetState): BudgetState {
  s = sanitizeState(s);
  // Obiettivo singolo vecchio → lista obiettivi.
  if ((!s.goals || s.goals.length === 0) && s.goal && s.goal.name && s.goal.target > 0) {
    s.goals = [{
      id: 'obiettivo-principale',
      name: s.goal.name, target: s.goal.target,
      saved: s.goal.saved || 0, date: s.goal.date || null,
      createdAt: 0,
    }];
  }
  if (!Array.isArray(s.goals)) s.goals = [];
  const valid = s.goals.some((g) => g.id === s.primaryGoalId);
  if (!valid) {
    const nearest = s.goals.slice().sort((a, b) => {
      const da = a.date || '9999-99'; const db = b.date || '9999-99';
      return da < db ? -1 : da > db ? 1 : 0;
    })[0];
    s.primaryGoalId = nearest ? nearest.id : null;
  }
  syncGoalMirror(s);
  return s;
}

function syncGoalMirror(s: BudgetState): void {
  const p = s.goals.find((g) => g.id === s.primaryGoalId) || null;
  s.goal = p
    ? { name: p.name, target: p.target, saved: p.saved, date: p.date || null }
    : { name: '', target: 0, saved: 0, date: null };
}

function loadState(): BudgetState {
  let parsed: any = null;
  try { parsed = JSON.parse(localStorage.getItem('easybudget-state') || 'null'); } catch (e) { parsed = null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return migrate(cloneDefault());
  return migrate(Object.assign(cloneDefault(), parsed));
}

let state: BudgetState = loadState();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
function save(): void {
  // Salvataggio immediato sul dispositivo: chiudere subito l'app non perde niente.
  saveNow();
}
function saveNow(): void {
  clearTimeout(saveTimer);
  try { localStorage.setItem('easybudget-state', JSON.stringify(state)); } catch (e) { /* idem */ }
}
window.addEventListener('beforeunload', saveNow);

let themePreference = 'system';
try {
  const savedTheme = localStorage.getItem('tema');
  if (savedTheme === 'dark' || savedTheme === 'light' || savedTheme === 'system') themePreference = savedTheme;
} catch (e) { /* tema di sistema */ }
function systemDark() {
  return typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(prefers-color-scheme: dark)').matches;
}
function applyTheme() {
  const dark = themePreference === 'dark' || (themePreference === 'system' && systemDark());
  if (dark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('tema', themePreference); } catch (e) { /* idem */ }
}
function setThemePreference(next) {
  if (!['light', 'dark', 'system'].includes(next)) return;
  themePreference = next;
  applyTheme();
  render();
}
function isDark() {
  return document.documentElement.dataset.theme === 'dark';
}
function toggleTheme() {
  setThemePreference(isDark() ? 'light' : 'dark');
}
// Telefono: niente focus automatico, altrimenti tastiera e calendario
// si aprono da soli. Con mouse/trackpad resta comodo.
function hasFinePointer() {
  return typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(pointer: fine)').matches;
}
function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
if (typeof window !== 'undefined' && window.matchMedia) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onScheme = () => { if (themePreference === 'system') { applyTheme(); render(); } };
  if (mq.addEventListener) mq.addEventListener('change', onScheme);
}
applyTheme();

/* ------------------------------------------------------------------ */
/* Utilità                                                             */
/* ------------------------------------------------------------------ */
function esc(v: unknown): string {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function clamp(n: number, lo: number, hi: number): number { return Math.max(lo, Math.min(hi, n)); }
function t(): Record<string, string> { return STRINGS[state.lang] || STRINGS.it; }
function locale(): string { return LOCALES[state.lang] || 'it-IT'; }

function eur(n: number): string {
  const numLocale = state.numberFormat === 'en' ? 'en-US' : state.numberFormat === 'it' ? 'it-IT' : locale();
  return new Intl.NumberFormat(numLocale, {
    style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always',
  }).format(Math.round(Number.isFinite(Number(n)) ? Number(n) : 0));
}
function fmtDay(d: Date): string {
  if (!d || Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(d);
}
function fmtMonth(d: Date): string {
  if (!d || Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(d);
}
function fmtMonthYear(ym: string): string {
  // 'YYYY-MM' → mese lungo + anno
  if (!validGoalMonth(ym)) return '';
  const parts = String(ym).split('-');
  return fmtMonth(new Date(Number(parts[0]), Number(parts[1]) - 1, 1));
}

function onlyAmount(v: string): string { return String(v).replace(/[^0-9.,]/g, ''); }
function parseAmount(v: unknown): number {
  let s = String(v == null ? '' : v).replace(/[\s€]/g, '').replace(/[^0-9.,]/g, '');
  if (!s || !/\d/.test(s)) return 0;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    // punto = migliaia, virgola = decimali
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',') && s.includes('.')) {
    // Ultimo separatore = decimali, gli altri sono migliaia.
    const dec = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
    s = s.slice(0, dec).replace(/[.,]/g, '') + '.' + s.slice(dec + 1).replace(/[.,]/g, '');
  } else if ((s.match(/,/g) || []).length > 1) {
    const dec = s.lastIndexOf(',');
    s = s.slice(0, dec).replace(/,/g, '') + '.' + s.slice(dec + 1);
  } else {
    s = s.replace(',', '.');
    const parts = s.split('.');
    if (parts.length > 2) s = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function startOfDay(d: Date): Date { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function daysInMonth(y: number, m: number): number { return new Date(y, m + 1, 0).getDate(); }
function isoDate(d: Date): string {
  const p = (x) => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function todayISO(): string { return isoDate(new Date()); }
function parseISODate(s: string): Date {
  if (!validISODate(s)) return new Date(NaN);
  const p = String(s).split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
function addMonthsClamp(d: Date, n: number, anchorDay?: number): Date {
  const y = d.getFullYear();
  const m = d.getMonth() + n;
  const target = new Date(y, m, 1);
  const day = Math.min(anchorDay || d.getDate(), daysInMonth(target.getFullYear(), target.getMonth()));
  return new Date(target.getFullYear(), target.getMonth(), day);
}

/* ------------------------------------------------------------------ */
/* Ciclo stipendio                                                     */
/* ------------------------------------------------------------------ */
function periodOf(s: Pick<BudgetState, 'payday' | 'salaryDate'>, today?: Date): Period {
  const now = startOfDay(today || new Date());
  let anchorDay = s.payday || 16;
  if (s.salaryDate) {
    const sd = parseISODate(s.salaryDate);
    if (!Number.isNaN(sd.getTime())) anchorDay = sd.getDate();
  }
  anchorDay = clamp(Math.round(anchorDay) || 16, 1, 31);
  // Occorrenza mensile più recente ≤ oggi (una salaryDate futura retrocede).
  let start = new Date(now.getFullYear(), now.getMonth(),
    Math.min(anchorDay, daysInMonth(now.getFullYear(), now.getMonth())));
  if (start > now) {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    start = new Date(prev.getFullYear(), prev.getMonth(),
      Math.min(anchorDay, daysInMonth(prev.getFullYear(), prev.getMonth())));
  }
  const next = addMonthsClamp(start, 1, anchorDay);
  const end = new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1);
  const daysTotal = Math.round((next - start) / 86400000);
  const daysLeft = Math.max(1, Math.round((next - now) / 86400000));
  return { start, next, end, daysTotal, daysLeft, anchorDay, key: isoDate(start) };
}

/* ------------------------------------------------------------------ */
/* Calcoli                                                             */
/* ------------------------------------------------------------------ */
function calc(s: BudgetState): Calc {
  const beniPrimari = (s.mandatory || []).reduce((a, m) => a + (Number(m.amount) || 0), 0);
  const rest = Math.max(0, s.salary - beniPrimari);
  const amounts = {
    fun: rest * s.pct.fun / 100,
    pac: rest * s.pct.pac / 100,
    emergency: rest * s.pct.emergency / 100,
  };
  const savedMonthly = amounts.pac + amounts.emergency;
  const period = periodOf(s);
  let adjust = 0;
  if (s.cycleAdjust && s.cycleAdjust.period === period.key) {
    adjust = clamp(Number(s.cycleAdjust.amount) || 0, 0, savedMonthly + amounts.fun);
  }
  const savedEff = Math.max(0, savedMonthly - adjust);
  const funEff = adjust > savedMonthly
    ? Math.max(0, amounts.fun - (adjust - savedMonthly))
    : amounts.fun;
  const pacEff = savedMonthly ? savedEff * amounts.pac / savedMonthly : 0;
  const emergEff = savedEff - pacEff;
  const savingsRate = s.salary ? savedEff / s.salary * 100 : 0;
  const perWeek = period.daysTotal ? funEff / (period.daysTotal / 7) : 0;
  const fixedPct = s.salary ? beniPrimari / s.salary * 100 : 0;
  return {
    beniPrimari, rest, amounts, savedMonthly, adjust,
    savedEff, funEff, pacEff, emergEff,
    savingsRate, perWeek, fixedPct, period,
  };
}

/* Le percentuali sono del RESTO dopo le spese fisse; somma sempre 100. */
function adjustPct(pct: Pct, key: keyof Pct, val: number): Pct {
  const order: (keyof Pct)[] = ['fun', 'pac', 'emergency'];
  const next: Pct = { fun: pct.fun, pac: pct.pac, emergency: pct.emergency };
  const v = clamp(Math.round(val), 0, 100);
  const others = order.filter((k) => k !== key);
  const remaining = 100 - v;
  const oldSum = others.reduce((a, k) => a + pct[k], 0);
  if (oldSum === 0) {
    next[others[0]] = Math.round(remaining / 2);
    next[others[1]] = remaining - next[others[0]];
  } else {
    others.forEach((k) => { next[k] = Math.round(pct[k] / oldSum * remaining); });
  }
  next[key] = v;
  const drift = 100 - (next.fun + next.pac + next.emergency);
  next[others[0]] += drift;
  return next;
}

/* ------------------------------------------------------------------ */
/* Cicli, bonifico, serie                                              */
/* ------------------------------------------------------------------ */
function currentEntry(s: BudgetState, period: Period): CycleEntry | null {
  return (s.cycles || []).find((c) => c.key === period.key) || null;
}
function upsertCycle(s: BudgetState, period: Period, c: Calc, patch?: Partial<CycleEntry>): CycleEntry {
  const entry: CycleEntry = Object.assign({
    key: period.key,
    salary: Math.round(s.salary),
    fixed: Math.round(c.beniPrimari),
    saved: Math.round(c.savedEff),
    fun: Math.round(c.funEff),
    bonifico: false,
  }, currentEntry(s, period) || {}, patch || {});
  // I valori del ciclo corrente si aggiornano sempre.
  entry.salary = Math.round(s.salary);
  entry.fixed = Math.round(c.beniPrimari);
  entry.fun = Math.round(c.funEff);
  if (!patch || patch.saved === undefined) entry.saved = Math.round(c.savedEff);
  const restCycles = (s.cycles || []).filter((x) => x.key !== period.key);
  s.cycles = [entry].concat(restCycles).slice(0, 60);
  return entry;
}
function primaryGoal(s: BudgetState): Goal | null {
  return s.goals.find((g) => g.id === s.primaryGoalId) || s.goals[0] || null;
}
function doBonifico(custom: number | null): void {
  const c = calc(state);
  const entry = currentEntry(state, c.period);
  if (entry && entry.bonifico) return; // doppio tocco: accredita una volta sola
  if (needsSalaryCheck(state, c)) {
    state.cycles = archivedCycles(state, c);
    state.salaryConfirmedPeriod = c.period.key;
  }
  const amount = Math.round(clamp(custom != null ? custom : c.savedEff, 0, c.savedEff));
  if (!(amount > 0)) return;
  upsertCycle(state, c.period, c, { bonifico: true, skipped: false, saved: amount });
  const p = primaryGoal(state);
  if (p) p.saved = (Number(p.saved) || 0) + amount;
  syncGoalMirror(state);
  save(); render();
}
function undoBonifico(): void {
  const c = calc(state);
  const entry = currentEntry(state, c.period);
  const back = entry ? Number(entry.saved) || 0 : 0;
  upsertCycle(state, c.period, c, { bonifico: false, skipped: false, saved: 0 });
  const p = primaryGoal(state);
  if (p && back) p.saved = Math.max(0, (Number(p.saved) || 0) - back);
  syncGoalMirror(state);
  save(); render();
}
function skipCycle(): void {
  const c = calc(state);
  const entry = currentEntry(state, c.period);
  if (entry && entry.bonifico) return;
  upsertCycle(state, c.period, c, { bonifico: false, skipped: true, saved: 0 });
  save(); render();
}
function streakOf(s: BudgetState, period: Period): number {
  const byKey: Record<string, CycleEntry> = {};
  (s.cycles || []).forEach((c) => { byKey[c.key] = c; });
  const cur = byKey[period.key];
  let i = (cur && (cur.bonifico || cur.skipped)) ? 0 : 1;
  let streak = 0;
  for (;;) {
    const d = addMonthsClamp(period.start, -i, period.anchorDay);
    const entry = byKey[isoDate(d)];
    if (!entry) break;
    if (entry.bonifico) streak += 1;
    else if (entry.skipped) { /* continua senza contare */ }
    else break;
    i += 1;
    if (i > 600) break;
  }
  return streak;
}
function historyOf(s: BudgetState): CycleEntry[] {
  const per = periodOf(s);
  return (s.cycles || []).filter((x) => x.key < per.key || x.bonifico || x.skipped)
    .slice().sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
}
function sortedGoals(s: BudgetState): Goal[] {
  // Scadenza crescente, senza data in fondo, pari data: ordine originale.
  return s.goals.map((g, i) => ({ g, i })).sort((a, b) => {
    const da = a.g.date || '9999-99';
    const db = b.g.date || '9999-99';
    if (da !== db) return da < db ? -1 : 1;
    return a.i - b.i;
  }).map((x) => x.g);
}
function goalRemaining(g: Goal): number { return Math.max(0, (Number(g.target) || 0) - (Number(g.saved) || 0)); }
function goalPct(g: Goal): number {
  return g.target > 0 ? clamp(Math.round((Number(g.saved) || 0) / g.target * 100), 0, 100) : 0;
}
function paydaysFor(remaining: number, savedEff: number): number | null {
  return savedEff > 0 ? Math.ceil(remaining / savedEff) : null;
}
/* Stipendi per l'obiettivo tenendo conto del ciclo corrente: questo mese
   entra savedEff (ridotto dall'eventuale imprevisto), dai prossimi il
   metti da parte pieno. Così un imprevisto fa slittare l'obiettivo di
   circa un mese, non lo allontana come se ogni mese fosse ridotto. */
function paydaysForGoal(remaining: number, c: Calc): number | null {
  if (!(remaining > 0)) return 0;
  if (remaining <= c.savedEff) return 1;
  if (!(c.savedMonthly > 0)) return null;
  return 1 + Math.ceil((remaining - c.savedEff) / c.savedMonthly);
}
/* Ogni ciclo si chiede quanto è arrivato davvero: il piano ricalcola sul
   mese vero. Niente domanda se già confermato o se il bonifico di questo
   ciclo è già fatto/saltato (non si tocca un ciclo chiuso). */
function needsSalaryCheck(s: BudgetState, c: Calc): boolean {
  if (s.salaryConfirmedPeriod === c.period.key) return false;
  const entry = currentEntry(s, c.period);
  return !(entry && (entry.bonifico || entry.skipped));
}
/* Prima di sovrascrivere lo stipendio, i mesi chiusi vengono archiviati
   nello storico sul dispositivo: quelli registrati restano, quelli mai
   confermati entrano con esito "bonifico non registrato". */
function archivedCycles(s, c) {
  const per = c.period;
  const known = [s.salaryConfirmedPeriod].concat((s.cycles || []).map((x) => x.key))
    .filter((k) => k && k < per.key).sort();
  const prevStart = addMonthsClamp(per.start, -1, per.anchorDay);
  let cursor = known.length ? parseISODate(known[known.length - 1]) : prevStart;
  if (Number.isNaN(cursor.getTime())) cursor = prevStart;
  const byKey = {};
  (s.cycles || []).forEach((x) => { byKey[x.key] = x; });
  for (let i = 0; i < 24 && cursor < per.start; i += 1) {
    const key = isoDate(cursor);
    if (!byKey[key]) {
      byKey[key] = {
        key, salary: Math.round(s.salary), fixed: Math.round(c.beniPrimari),
        saved: 0, fun: Math.round(c.amounts.fun),
        bonifico: false, skipped: false, bonus: 0,
      };
    }
    cursor = addMonthsClamp(cursor, 1, per.anchorDay);
  }
  return Object.keys(byKey).sort().map((k) => byKey[k]).slice(-60);
}
/* Conferma lo stipendio del ciclo: archivia il mese scorso, il nuovo
   importo sovrascrive il vecchio e il piano si ricalcola. Bonus fuori
   dal calcolo mensile; se richiesto va nell'obiettivo principale.
   L'imprevisto del ciclo non viene cancellato. */
function confirmCycleSalary(amount, bonus, bonusToGoal) {
  const before = calc(state);
  const archived = archivedCycles(state, before);
  const existing = currentEntry(state, before.period);
  const p = primaryGoal(state);
  state.salary = clamp(amount, 0, 1000000);
  // Nei mesi corti (31 gen -> 28 feb) l'ancora resta il 31.
  if (before.period.start.getDate() === before.period.anchorDay) {
    state.salaryDate = before.period.key;
    state.payday = before.period.anchorDay;
  }
  state.salaryConfirmedPeriod = before.period.key;
  state.cycles = archived.filter((x) => x.key !== before.period.key);
  const c = calc(state);
  const b = clamp(Math.round(bonus || 0), 0, 1000000);
  const toGoal = !!(b > 0 && bonusToGoal && p && p.name && p.target > 0);
  upsertCycle(state, c.period, c, {
    bonus: (existing ? Number(existing.bonus) || 0 : 0) + b,
    bonusToGoal: toGoal || !!(existing && existing.bonusToGoal),
    bonifico: !!(existing && existing.bonifico),
    skipped: !!(existing && existing.skipped),
    saved: existing ? Number(existing.saved) || 0 : 0,
  });
  if (toGoal) {
    p.saved = (Number(p.saved) || 0) + b;
    syncGoalMirror(state);
  }
  ui.cycleAmount = null; ui.cycleBonus = ''; ui.cycleError = '';
  ui.salaryDismissed = null;
  ui.welcomeMonthly = true;
  ui.welcome = 'open';
  save(); render();
}

/* -+ */
/* Stato interfaccia (non salvato)                                     */
/* ------------------------------------------------------------------ */
const ui: UiState = {
  view: 'dashboard',
  ob: null,               // bozza onboarding
  lessOpen: false, lessAmount: '', lessError: '',
  cycleAmount: null, cycleBonus: '', cycleBonusGoal: true, cycleError: '',
  settingsMsg: '', settingsError: '',
  imprevistoOpen: false, imprevistoAmount: '', imprevistoError: '',
  openGoalId: null, confirmRemoveGoalId: null,
  newGoal: { name: '', target: '', date: '' }, newGoalError: '',
  addFixed: { name: '', amount: '' }, addFixedError: '',
  settingsConfirm: null,  // 'redo' | 'wipe'
  donutSel: null,
  rawFocus: null,         // {fid, value}: testo grezzo del campo in modifica
  autofocus: false,
  focusFid: null,
  noFocusRestore: false,
  lastRenderKey: null, // vista/step dell'ultimo render: fade solo se cambia
  splash: 'visible', welcome: 'hidden', welcomeMonthly: false,
  salaryDismissed: null, showAllHistory: false,
  supportCategory: 'problema', supportText: '', supportMsg: '', supportError: '',
};

const PROFILES: { id: Profile; label: string; sub: string }[] = [
  { id: 'single', label: 'Single', sub: 'Vivo da solo' },
  { id: 'coppia', label: 'Coppia', sub: 'In due' },
  { id: 'famiglia', label: 'Famiglia', sub: 'Con figli' },
];
const GOAL_PRESETS: string[] = ['Vacanza', 'Fondo emergenza', 'Auto', 'Casa', 'Libertà'];
const FIXED_PRESETS: string[] = ['Affitto', 'Mutuo', 'Bollette', 'Alimentari', 'Assicurazione auto', 'Finanziamento', 'Abbonamenti'];
const MARKER = 'EasyBudget · versione VS Code 26 dicembre';

function fieldVal(fid: string, computed: string): string {
  if (ui.rawFocus && ui.rawFocus.fid === fid) return ui.rawFocus.value;
  return computed;
}
function moneyVal(fid: string, n: number): string {
  return fieldVal(fid, n ? String(Math.round(n * 100) / 100) : '');
}

function render(): void {
  const noFocusRestore = ui.noFocusRestore; ui.noFocusRestore = false;
  const app = document.getElementById('app') as HTMLElement;
  const active = document.activeElement as HTMLInputElement | null;
  let fid: string | null = null; let selStart: number | null = null; let selEnd: number | null = null;
  if (active && active.dataset && active.dataset.fid) {
    fid = active.dataset.fid;
    try { selStart = active.selectionStart; selEnd = active.selectionEnd; } catch (e) { /* date/range */ }
  }
  // Fade/stagger SOLO a cambio vista o step onboarding. Ogni controllo
  // interno (pulsanti, slider, chip, campi, donut) aggiorna la stessa
  // vista: render senza animazione, niente flicker/transizione pagina.
  if (state.flowVersion < 4 && !ui.ob) initOb();
  const renderKey = state.flowVersion < 4
    ? 'ob:' + (ui.ob ? ui.ob.step : 0)
    : 'view:' + ui.view;
  const animate = ui.lastRenderKey !== renderKey;
  ui.lastRenderKey = renderKey;
  const scrollX = window.scrollX || 0;
  const scrollY = window.scrollY || 0;
  document.documentElement.lang = state.lang || 'it';
  app.dataset.animate = animate ? '1' : '0';
  app.innerHTML = (state.flowVersion < 4 ? onboardingHtml() : mainHtml()) + overlaysHtml();
  document.body.style.overflow = (ui.welcome !== 'hidden' || showSalaryPopup()) ? 'hidden' : '';
  bindSliders();
  if (animate && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  if (!animate && typeof window.scrollTo === 'function') window.scrollTo(scrollX, scrollY);
  if (ui.autofocus) {
    ui.autofocus = false;
    const el = hasFinePointer() ? app.querySelector('[data-autofocus]') as HTMLInputElement | null : null;
    if (el) { el.focus(); try { el.select(); } catch (e) { /* date */ } }
    if (!animate && typeof window.scrollTo === 'function') window.scrollTo(scrollX, scrollY);
    return;
  }
  if (ui.focusFid) {
    const target = app.querySelector('[data-fid="' + ui.focusFid + '"]') as HTMLInputElement | null;
    ui.focusFid = null;
    if (target) {
      target.focus(); try { target.select(); } catch (e) { /* date */ }
      if (!animate && typeof window.scrollTo === 'function') window.scrollTo(scrollX, scrollY);
      return;
    }
  }
  if (fid && !noFocusRestore) {
    const el = app.querySelector('[data-fid="' + fid + '"]') as HTMLInputElement | null;
    if (el) {
      el.focus();
      if (selStart != null) { try { el.setSelectionRange(selStart, selEnd); } catch (e) { /* idem */ } }
    }
  }
  if (!animate && typeof window.scrollTo === 'function') window.scrollTo(scrollX, scrollY);
}

function themeButton(): string {
  return '<button type="button" class="theme-pill" data-action="theme" data-fid="theme">'
    + (isDark() ? '☀ Chiaro' : '☾ Scuro') + '</button>';
}
/* Logo con significato: cerchio in tre archi uguali e simmetrici con
   estremi smussati (metti da parte smeraldo in basso, svaghi lime a
   destra, primarie salvia a sinistra), € al centro, niente pallino. */
function logoMarkHtml(cls, animated) {
  const seg = (n) => (animated ? ' class="logo-seg logo-seg-' + n + '"' : '');
  return '<svg viewBox="0 0 120 120" class="' + cls + '" aria-hidden="true">'
    + '<g fill="none" stroke-width="17" stroke-linecap="round" transform="rotate(-80 60 60)">'
    + '<circle cx="60" cy="60" r="44" pathLength="360" stroke="var(--c-invest)" stroke-dasharray="78 282" stroke-dashoffset="-131"' + seg(1) + '/>'
    + '<circle cx="60" cy="60" r="44" pathLength="360" stroke="var(--c-fun)" stroke-dasharray="78 282" stroke-dashoffset="-11"' + seg(2) + '/>'
    + '<circle cx="60" cy="60" r="44" pathLength="360" stroke="var(--c-prim)" stroke-dasharray="78 282" stroke-dashoffset="-251"' + seg(3) + '/>'
    + '</g>'
    + '<text x="60" y="61" text-anchor="middle" dominant-baseline="central" fill="var(--text)" '
    + 'font-family="Sora, system-ui, sans-serif" font-size="40" font-weight="800"'
    + (animated ? ' class="logo-euro"' : '') + '>' + CURRENCY_SYMBOL + '</text></svg>';
}
function logoHtml() {
  return '<span class="logo-wrap">' + logoMarkHtml('logo-mark', false)
    + '<span class="logo">Easy<span class="accent">Budget</span></span></span>';
}
function splashHtml() {
  if (ui.splash === 'hidden') return '';
  return '<div class="launch-splash' + (ui.splash === 'leaving' ? ' is-leaving' : '')
    + '" data-action="splash-skip" aria-hidden="true"><div class="launch-inner">'
    + logoMarkHtml('launch-logo', true)
    + '<p class="launch-word display">Easy<span class="accent">Budget</span></p>'
    + '<p class="launch-tagline">Il budget facile</p></div></div>';
}
function closeWelcome() {
  if (ui.welcome !== 'open') return;
  ui.view = 'dashboard';
  ui.welcome = 'closing';
  render();
  setTimeout(() => { ui.welcome = 'hidden'; render(); }, 200);
}
function welcomeHtml() {
  if (ui.welcome === 'hidden') return '';
  const s = t();
  const closing = ui.welcome === 'closing' ? ' is-closing' : '';
  return '<div class="popup-backdrop' + closing + '" data-action="welcome-close">'
    + '<div class="popup-card welcome-card' + closing + '" role="dialog" aria-modal="true" '
    + 'aria-labelledby="popup-perfetto-titolo" data-welcome-popup>'
    + '<span class="welcome-check" aria-hidden="true">✓</span>'
    + '<h2 id="popup-perfetto-titolo" class="display welcome-title">' + s.perfetto + '</h2>'
    + '<p class="welcome-text">' + s.pianoPronto
    + (ui.welcomeMonthly ? '<span class="welcome-sub">' + s.pianoProntoMese + '</span>' : '')
    + '</p>'
    + '<button type="button" class="btn-primary" data-action="welcome-close">'
    + s.vaiDashboard + ' →</button></div></div>';
}
function showSalaryPopup() {
  if (state.flowVersion < 4 || ui.welcome !== 'hidden' || ui.splash !== 'hidden') return false;
  const c = calc(state);
  return needsSalaryCheck(state, c) && ui.salaryDismissed !== c.period.key;
}
function salaryFormHtml(submitLabel) {
  const s = t();
  const p = primaryGoal(state);
  const amountVal = ui.cycleAmount === null ? '' : ui.cycleAmount;
  return '<form data-form="cycle-salary" class="mt12" novalidate>'
    + '<div class="grid2">'
    + '<label class="field-label">' + s.stipendio + ' (€)'
    + '<input class="input2 mt4 num" data-fid="cycle-amount" data-bind="cycle-amount" '
    + 'inputmode="decimal" pattern="[0-9.,]*" maxlength="12" placeholder="'
    + Math.round(state.salary) + '" aria-label="' + esc(s.quantoArrivato) + '" value="'
    + esc(fieldVal('cycle-amount', amountVal)) + '"></label>'
    + '<label class="field-label">' + s.bonusFuori + ' (€)'
    + '<input class="input2 mt4 num" data-fid="cycle-bonus" data-bind="cycle-bonus" '
    + 'inputmode="decimal" pattern="[0-9.,]*" maxlength="12" placeholder="0" value="'
    + esc(fieldVal('cycle-bonus', ui.cycleBonus)) + '"></label></div>'
    + (p && p.name && p.target > 0
      ? '<label class="mt12 flex items-center gap8 text14 semibold">'
        + '<input type="checkbox" data-fid="cycle-bonus-goal" data-bind="cycle-bonus-goal"'
        + (ui.cycleBonusGoal ? ' checked' : '') + '> ' + s.mettiBonusSu
        + ' «' + esc(p.name) + '»</label>' : '')
    + (ui.cycleError ? '<p class="error" role="alert">' + esc(ui.cycleError) + '</p>' : '')
    + '<button type="submit" class="btn-primary">' + submitLabel + '</button></form>';
}
function salaryPopupHtml() {
  if (!showSalaryPopup()) return '';
  const s = t();
  const c = calc(state);
  const per = c.period;
  const prevStart = addMonthsClamp(per.start, -1, per.anchorDay);
  const prev = (state.cycles || []).find((x) => x.key === isoDate(prevStart)) || null;
  const cell = (label: string, val: number, style?: string) => '<div class="minw0"><dt>' + label + '</dt>'
    + '<dd class="display num"' + (style ? ' style="' + style + '"' : '') + '>' + eur(val) + '</dd></div>';
  const esito = prev && prev.bonifico ? s.bonificoFatto + ' ✓'
    : prev && prev.skipped ? s.meseSaltato : s.nonRegistrato;
  return '<div class="popup-backdrop popup-bottom">'
    + '<div class="popup-card salary-card" role="dialog" aria-modal="true" '
    + 'aria-labelledby="popup-stipendio-titolo" data-salary-popup>'
    + '<div class="flex items-start justify-between gap12">'
    + '<h2 id="popup-stipendio-titolo" class="display salary-title">' + s.quantoArrivato + '</h2>'
    + '<button type="button" class="popup-x" data-action="salary-dismiss" aria-label="'
    + esc(s.nonAncoraArrivato) + '">✕</button></div>'
    + '<p class="mt8 dim">' + (state.lang === 'en'
      ? "A new cycle starts today. The new amount replaces last month's salary and the plan recalculates; last month stays in your history on this device."
      : 'Oggi parte il nuovo ciclo. Il nuovo importo sovrascrive lo stipendio del mese scorso e il piano si ricalcola; il mese scorso resta nello storico su questo dispositivo.')
    + '</p>'
    + '<div class="mt16 radius24 surface2 px16 py12">'
    + '<p class="kicker dim">' + s.meseScorso + ' · <span class="capitalize">'
    + fmtMonth(prevStart) + '</span></p>'
    + '<dl class="history-grid num mt8">'
    + cell(s.stipendio, prev ? prev.salary : state.salary)
    + cell(s.spesePrimarie, prev ? prev.fixed : c.beniPrimari)
    + cell(s.mettiDaParte, prev ? prev.saved : 0, 'color:var(--accent)')
    + cell(s.svaghi, prev ? prev.fun : c.amounts.fun)
    + '</dl>'
    + '<p class="mt8 text14 semibold dim">' + esito
    + (prev && prev.bonus > 0 ? ' · bonus ' + eur(prev.bonus) : '') + '</p></div>'
    + salaryFormHtml(s.nuovoCiclo)
    + '<button type="button" class="btn-back" data-action="salary-dismiss">'
    + s.nonAncoraArrivato + '</button>'
    + '</div></div>';
}
function overlaysHtml() {
  return splashHtml() + salaryPopupHtml() + welcomeHtml();
}

function mainHtml(): string {
  const s = t();
  const views: [string, string][] = [
    ['dashboard', 'Dashboard'],
    ['stipendio', s.stipendio],
    ['obiettivi', s.obiettivi],
    ['impostazioni', s.impostazioni],
  ];
  const title = (views.find((v) => v[0] === ui.view) || views[0])[1];
  let body = '';
  if (ui.view === 'stipendio') body = stipendioHtml();
  else if (ui.view === 'obiettivi') body = obiettiviHtml();
  else if (ui.view === 'impostazioni') body = impostazioniHtml();
  else body = dashboardHtml();
  return '<header class="flex justify-between items-center pt16">'
    + logoHtml() + themeButton() + '</header>'
    + '<nav class="nav" aria-label="Sezioni">'
    + views.map(([v, label]) =>
      '<button type="button" data-action="view" data-view="' + v + '" data-fid="view-' + v + '"'
      + (ui.view === v ? ' class="active" aria-current="page"' : '') + '>'
      + esc(label) + '</button>').join('')
    + '</nav>'
    + '<h1 class="view-title">' + esc(title) + '</h1>'
    + '<div class="fade-page">' + body + '</div>'
    + '<p class="marker">' + MARKER + '</p>';
}

/* ------------------------------------------------------------------ */
/* Onboarding (6 step, precompilato dallo stato)                       */
/* ------------------------------------------------------------------ */
const STEP_LABELS = [
  '1 · Chi sei?', '2 · Quanto entra?', '2 · Quanto entra?',
  '3 · Spese fisse', '4 · Il tuo obiettivo', '5 · Quanto risparmiare',
];
function obPresets(profile: Profile | null): string[] {
  if (profile === 'famiglia') {
    return ['Affitto', 'Bollette', 'Alimentari', 'Scuola e figli', 'Finanziamento', 'Assicurazione auto'];
  }
  return ['Affitto', 'Bollette', 'Alimentari', 'Finanziamento', 'Assicurazione auto'];
}
function buildObExpenses(profile: Profile | null, keepRows: ObExpense[] | null): ObExpense[] {
  const presets = obPresets(profile);
  const savedByLabel: Record<string, number> = {};
  (state.mandatory || []).forEach((m) => {
    savedByLabel[String(m.label).toLowerCase()] = m.amount;
  });
  const keepByLabel: Record<string, ObExpense> = {};
  (keepRows || []).forEach((r) => { keepByLabel[r.label.toLowerCase()] = r; });
  const rows = presets.map((label) => {
    const keep = keepByLabel[label.toLowerCase()];
    if (keep) return { label, amount: keep.amount, custom: false };
    const saved = savedByLabel[label.toLowerCase()];
    return { label, amount: saved ? String(saved) : '', custom: false };
  });
  // Spese salvate non-preset (esclusa 'telefono') + righe custom già aggiunte.
  const seen: Record<string, boolean> = {};
  rows.forEach((r) => { seen[r.label.toLowerCase()] = true; });
  (state.mandatory || []).forEach((m) => {
    const key = String(m.label).toLowerCase();
    if (!seen[key] && key !== 'telefono' && !keepByLabel[key]) {
      rows.push({ label: m.label, amount: m.amount ? String(m.amount) : '', custom: true });
      seen[key] = true;
    }
  });
  (keepRows || []).forEach((r) => {
    const key = r.label.toLowerCase();
    if (r.custom && !seen[key]) { rows.push(r); seen[key] = true; }
  });
  return rows;
}
function initOb(): void {
  const p = primaryGoal(state);
  const saveShare = state.pct.pac + state.pct.emergency;
  const denom = state.pct.pac + state.pct.emergency;
  ui.ob = {
    step: 0,
    profile: state.profile || null,
    amount: String(state.salary || ''),
    salaryDate: state.salaryDate || todayISO(),
    expenses: buildObExpenses(state.profile, null),
    addName: '', addAmount: '',
    goalName: p ? p.name : '',
    goalTarget: p && p.target ? String(p.target) : '',
    goalDate: p && p.date ? p.date : '',
    goalSaved: p && p.saved ? String(p.saved) : (state.goal.saved ? String(state.goal.saved) : ''),
    saveShare,
    shareTouched: false,
    pacRatio: denom ? state.pct.pac / denom : 0.4,
    error: '',
  };
}
function obDerived(): ObDerived {
  const ob = ui.ob;
  const obAmount = parseAmount(ob.amount);
  const obFixed = ob.expenses.reduce((a, r) => a + parseAmount(r.amount), 0);
  const obRest = Math.max(0, obAmount - obFixed);
  const pacPct = Math.round(ob.saveShare * ob.pacRatio);
  const emergPct = ob.saveShare - pacPct;
  const obPac = obRest * pacPct / 100;
  const obEmerg = obRest * emergPct / 100;
  const obSaved = obPac + obEmerg;
  const obFun = obRest * (100 - ob.saveShare) / 100;
  return { obAmount, obFixed, obRest, pacPct, emergPct, obPac, obEmerg, obSaved, obFun };
}
function obTitle(text: string): string {
  if (text.endsWith('?')) {
    return '<h1 class="ob-title">' + esc(text.slice(0, -1)) + '<span class="q">?</span></h1>';
  }
  return '<h1 class="ob-title">' + esc(text) + '</h1>';
}
function emergencyBoxHtml(fixed: number, action: string, id?: string): string {
  // Box "consigliato 3 mesi" con bottone Usa (onboarding e dettaglio obiettivo).
  return '<div class="flex flex-wrap items-center gap12 radius24 p16 forest mt16">'
    + '<p class="flex1 text15" style="min-width:200px">Consigliato: almeno <strong>3 mesi di spese primarie</strong>, cioè '
    + '<strong class="num">' + eur(fixed * 3) + '</strong> (3 × <span class="num">' + eur(fixed) + '</span>).</p>'
    + '<button type="button" class="pill btn-accent px16 py10 text14" data-action="' + action + '"'
    + (id ? ' data-id="' + esc(id) + '"' : '') + '>Usa ' + eur(fixed * 3) + '</button>'
    + '</div>';
}

function onboardingHtml(): string {
  if (!ui.ob) initOb();
  const ob = ui.ob;
  const d = obDerived();
  let inner = '';

  if (ob.step === 0) {
    inner = obTitle('Chi sei?')
      + '<p class="mt12 dim">Il budget facile: gratuito, senza login, i dati restano solo '
      + 'su questo dispositivo. Prima vedi come funziona; le spese fisse già pronte '
      + 'cambiano in base a questo.</p>'
      + '<div class="mt32 space12">'
      + PROFILES.map((p) =>
        '<button type="button" class="profile-card' + (ob.profile === p.id ? ' sel' : '')
        + '" data-action="ob-profile" data-profile="' + p.id + '" aria-pressed="' + (ob.profile === p.id) + '">'
        + '<span><span class="profile-label">' + p.label + '</span>'
        + '<span class="profile-sub">' + p.sub + '</span></span>'
        + '<span class="check-circle">✓</span></button>').join('')
      + '</div>';
  } else if (ob.step === 1) {
    inner = obTitle('Quanto entra?')
      + '<p class="mt12 dim">Lo stipendio netto di questo ciclo, quanto hai preso. '
      + 'Ogni ciclo te lo richiediamo e il piano ricalcola sul mese vero. '
      + 'Resta salvato solo qui: non viene condiviso con nessuno.</p>'
      + '<div class="amount-hero mt32">'
      + '<input data-autofocus data-fid="ob-amount" data-bind="ob-amount" inputmode="decimal" '
      + 'pattern="[0-9.,]*" maxlength="12" placeholder="2.000" autocomplete="off" '
      + 'aria-label="Quanto entra" value="' + esc(fieldVal('ob-amount', ob.amount)) + '">'
      + '<span class="eur-sign">€</span></div>';
  } else if (ob.step === 2) {
    const date = ob.salaryDate ? parseISODate(ob.salaryDate) : null;
    let preview = '';
    if (date && !Number.isNaN(date.getTime())) {
      const per = periodOf({ payday: date.getDate(), salaryDate: ob.salaryDate });
      preview = '<div class="mt16 radius24 surface2 px20 py16 text15 num">'
        + '<strong>Ciclo ' + fmtDay(per.start) + ' – ' + fmtDay(per.end) + '</strong> '
        + '<span class="dim">· prossimo stipendio il ' + fmtDay(per.next) + ', tra '
        + per.daysLeft + (per.daysLeft === 1 ? ' giorno' : ' giorni') + '</span></div>';
    }
    inner = obTitle("Quando l'hai ricevuto?")
      + '<p class="mt12 dim">Il giorno di paga: da quel giorno parte il tuo ciclo.</p>'
      + '<input data-autofocus type="date" class="input mt32 text24 bold" data-fid="ob-date" '
      + 'data-bind="ob-date" max="' + todayISO() + '" aria-label="Quando hai ricevuto lo stipendio" '
      + 'value="' + esc(ob.salaryDate || '') + '">'
      + preview;
  } else if (ob.step === 3) {
    const who = ob.profile ? ob.profile : 'te';
    inner = obTitle('Spese fisse')
      + '<p class="mt12 dim">Voci già pronte per ' + esc(who)
      + ': scrivi solo quelle che hai, le altre lasciale vuote.</p>'
      + '<div class="mt24 space8">'
      + ob.expenses.map((r, i) =>
        '<div class="flex items-center gap12 card px20 py12">'
        + '<span class="flex1 minw0 semibold">' + esc(r.label) + '</span>'
        + '<input class="input-sm num text-right bold" style="width:96px" data-fid="ob-exp-' + i + '" '
        + 'data-bind="ob-exp" data-index="' + i + '" inputmode="decimal" pattern="[0-9.,]*" maxlength="10" '
        + 'placeholder="0" aria-label="' + esc(r.label) + ' (€ al mese)" value="'
        + esc(fieldVal('ob-exp-' + i, r.amount)) + '">'
        + '<span class="bold dim">€</span>'
        + (r.custom
          ? '<button type="button" class="surface2 bold dim" style="width:36px;height:36px;border-radius:999px;flex-shrink:0" '
            + 'data-action="ob-exp-remove" data-index="' + i + '" aria-label="Rimuovi ' + esc(r.label) + '">✕</button>'
          : '')
        + '</div>').join('')
      + '</div>'
      + '<div class="mt12 surface2 radius24 px20 py16">'
      + '<p class="display bold text16">+ Aggiungi una spesa</p>'
      + '<div class="flex flex-wrap items-end gap8 mt12">'
      + '<label class="field-label flex1" style="min-width:144px">Nome'
      + '<input class="input-sm surface mt4 wfull" style="font-size:16px;padding:12px 16px" data-fid="ob-add-name" '
      + 'data-bind="ob-add-name" maxlength="60" placeholder="Es. Palestra" value="'
      + esc(fieldVal('ob-add-name', ob.addName)) + '"></label>'
      + '<label class="field-label" style="width:112px">€ al mese'
      + '<input class="input-sm surface mt4 wfull num text-right bold" data-fid="ob-add-amount" '
      + 'data-bind="ob-add-amount" inputmode="decimal" pattern="[0-9.,]*" maxlength="10" placeholder="0" value="'
      + esc(fieldVal('ob-add-amount', ob.addAmount)) + '"></label>'
      + '<button type="button" class="pill btn-accent px20 py12" data-action="ob-exp-add">Aggiungi</button>'
      + '</div></div>'
      + '<div class="mt16 radius24 surface2 px20 py16 text15 num">'
      + '<strong>Totale fisso ' + eur(d.obFixed) + '</strong> '
      + '<span class="dim">· ti resta ' + eur(d.obRest) + ' da ripartire</span></div>';
  } else if (ob.step === 4) {
    const target = parseAmount(ob.goalTarget);
    const showEmergency = /emergenza/i.test(ob.goalName) && d.obFixed > 0;
    inner = obTitle('Per cosa metti da parte?')
      + '<p class="mt12 dim">Un obiettivo con nome e data muove più di un numero. Puoi anche saltare.</p>'
      + '<div class="mt24 flex flex-wrap gap8">'
      + GOAL_PRESETS.map((n) =>
        '<button type="button" class="chip' + (ob.goalName === n ? ' sel' : '')
        + '" data-action="ob-goal-preset" data-name="' + esc(n) + '">' + esc(n) + '</button>').join('')
      + '</div>'
      + '<div class="mt20 space12">'
      + '<label class="field-label">Nome dell\'obiettivo'
      + '<input class="input mt4" data-fid="ob-goal-name" data-bind="ob-goal-name" maxlength="80" '
      + 'placeholder="Es. Vacanza a luglio" value="' + esc(fieldVal('ob-goal-name', ob.goalName)) + '"></label>'
      + '<div class="grid2">'
      + '<label class="field-label">Quanto ti serve (€)'
      + '<input class="input mt4 num" data-fid="ob-goal-target" data-bind="ob-goal-target" inputmode="decimal" '
      + 'pattern="[0-9.,]*" maxlength="12" placeholder="1.200" value="'
      + esc(fieldVal('ob-goal-target', ob.goalTarget)) + '"></label>'
      + '<label class="field-label">Entro quando'
      + '<input type="date" class="input mt4 text16" style="padding:16px" data-fid="ob-goal-date" '
      + 'data-bind="ob-goal-date" min="' + todayISO() + '" value="'
      + esc(ob.goalDate ? ob.goalDate + '-01' : '') + '"></label>'
      + '</div>'
      + (showEmergency ? emergencyBoxHtml(d.obFixed, 'ob-use-emergency') : '')
      + '<label class="field-label">Già messo da parte (€, se ce l\'hai)'
      + '<input class="input mt4 num" data-fid="ob-goal-saved" data-bind="ob-goal-saved" inputmode="decimal" '
      + 'pattern="[0-9.,]*" maxlength="12" placeholder="0" value="'
      + esc(fieldVal('ob-goal-saved', ob.goalSaved)) + '"></label>'
      + '</div>'
      + (target > 0 ? '' : '');
  } else {
    const sub = ob.goalName.trim()
      ? 'Proposta calcolata per arrivare a «' + esc(ob.goalName.trim()) + '»'
        + (ob.goalDate ? ' entro ' + fmtMonthYear(ob.goalDate) : '')
        + '. Se è troppo, abbassala: la data si sposta, nessuna bocciatura.'
      : 'Proposta già calcolata sul resto dopo le spese fisse. Muovila come vuoi.';
    inner = obTitle('Quanto risparmiare?')
      + '<p class="mt12 dim">' + sub + '</p>'
      + '<p class="big-num num mt32" data-ob-saved>' + eur(d.obSaved) + '</p>'
      + '<p class="mt8 text15 semibold dim num" data-ob-sub>' + ob.saveShare + '% del resto (' + eur(d.obRest)
      + ') · Risparmio ' + eur(d.obPac) + ' · Conto emergenza ' + eur(d.obEmerg) + '</p>'
      + '<div class="slider-row mt16" style="color:var(--accent)">'
      + '<button type="button" class="slider-btn40" data-action="ob-share-step" data-delta="-1" aria-label="Meno">−</button>'
      + '<input type="range" min="0" max="100" step="1" value="' + ob.saveShare + '" '
      + 'data-slider="ob-share" data-fid="slider-ob-share" aria-label="Quanto risparmiare, percentuale del resto">'
      + '<button type="button" class="slider-btn40" data-action="ob-share-step" data-delta="1" aria-label="Più">+</button>'
      + '</div>'
      + '<div class="three-nums mt16">'
      + '<div class="three-num"><p class="kicker dim">Metti da parte</p>'
      + '<p class="three-value num accent" data-ob-card-saved>' + eur(d.obSaved) + '</p>'
      + '<p class="mt4 text13 semibold dim">Prima di spendere</p></div>'
      + '<div class="three-num"><p class="kicker dim">Svaghi</p>'
      + '<p class="three-value num" data-ob-card-fun>' + eur(d.obFun) + '</p>'
      + '<p class="mt4 text13 semibold dim">Senza sensi di colpa</p></div>'
      + '<div class="three-num"><p class="kicker dim">Spese primarie già coperte</p>'
      + '<p class="three-value num dim" data-ob-card-fixed>' + eur(d.obFixed) + '</p>'
      + '<p class="mt4 text13 semibold dim">Già contate</p></div>'
      + '</div>'
      + '<p class="mt12 text14 semibold dim text-center">Il piano regge fino al prossimo stipendio</p>';
  }

  const primaryLabel = ob.step === 5 ? 'Inizia il ciclo →' : 'Continua →';
  return '<header class="ob-header">'
    + '<span class="logo-wrap">' + logoMarkHtml('logo-mark-sm', false) + '<span class="ob-logo">Easy<span class="accent">Budget</span></span>'
    + ' <span class="dim text14 bold">· ' + STEP_LABELS[ob.step] + '</span></span>'
    + themeButton() + '</header>'
    + '<div class="progress" aria-hidden="true">'
    + STEP_LABELS.map((_, i) => '<span class="' + (i <= ob.step ? 'on' : '') + '"></span>').join('')
    + '</div>'
    + '<div class="ob-center"><form data-form="ob-next" novalidate>'
    + '<div class="fade-page">' + inner + '</div>'
    + (ob.error ? '<p class="error" role="alert">' + esc(ob.error) + '</p>' : '')
    + '<button type="submit" class="btn-primary">' + primaryLabel + '</button>'
    + (ob.step === 4
      ? '<button type="button" class="btn-back" data-action="ob-skip-goal">Per ora senza obiettivo</button>'
      : '')
    + (ob.step > 0
      ? '<button type="button" class="btn-back" data-action="ob-back">← Indietro</button>'
      : '')
    + '</form></div>'
    + '<p class="marker">' + MARKER + '</p>';
}

/* ------------------------------------------------------------------ */
/* Overlay obiettivo completato                                         */
/* ------------------------------------------------------------------ */
function completedOverlay(): string {
  return '<div class="completed-overlay" aria-hidden="true"><span class="completed-circle">'
    + '<svg viewBox="0 0 100 100" fill="none">'
    + '<path d="M 78 22 A 40 40 0 1 0 88 42" stroke="var(--c-fun)" stroke-width="10" stroke-linecap="round"/>'
    + '<path d="M 32 52 L 45 65 L 70 36" stroke="var(--accent)" stroke-width="11" '
    + 'stroke-linecap="round" stroke-linejoin="round"/>'
    + '</svg></span></div>';
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */
function dashboardHtml(): string {
  const s = t();
  const c = calc(state);
  const per = c.period;
  const entry = currentEntry(state, per);
  const streak = streakOf(state, per);
  const streakLabel = streak + ' ' + (streak === 1 ? s.meseDiFila : s.mesiDiFila);
  const p = primaryGoal(state);

  /* Ogni ciclo: quanto è arrivato stavolta? Il piano ricalcola sul mese
     vero; bonus e tredicesima restano fuori dal calcolo mensile. */
  let cycleCard = '';
  if (needsSalaryCheck(state, c) && ui.salaryDismissed === per.key) {
    const amountVal = ui.cycleAmount === null ? String(state.salary || '') : ui.cycleAmount;
    cycleCard = '<section class="card mt12 p20">'
      + '<h2 class="section-title">' + s.quantoArrivato + '</h2>'
      + '<p class="mt4 text14 dim">' + (per.daysLeft === per.daysTotal ? s.oggiGiornoDiPaga + '. ' : '')
      + (state.lang === 'en'
        ? 'Last month is saved in your history and the plan recalculates on this real month. Bonuses stay outside the monthly calculation.'
        : 'Il mese scorso viene salvato nello storico e il piano si ricalcola su questo mese vero. Bonus, tredicesima e quattordicesima restano fuori dal calcolo mensile.')
      + '</p>' + salaryFormHtml(s.nuovoCiclo) + '</section>';
  }

  /* Hero: tre numeri veri, colonne simmetriche. Niente totale che mescola
     spese primarie e svaghi. Azioni sulla stessa riga. */
  let heroActions = '';
  if (entry && entry.bonifico) {
    heroActions = '<div class="hero-actions-done mt12">'
      + '<span class="pill surface px16 py12 text-center">' + s.bonificoFatto + ' ✓</span>'
      + '<span class="hero-dim semibold text-center">' + s.serieGentile + ': ' + streakLabel + '</span>'
      + '<button type="button" class="px12 py8 text14 bold hero-dim" data-action="undo-bonifico">Annulla</button>'
      + '</div>';
  } else if (entry && entry.skipped) {
    heroActions = '<div class="hero-actions-done mt12">'
      + '<span class="pill surface px16 py12 text-center">Questo mese saltiamo, nessun problema</span>'
      + '<span class="hero-dim semibold text-center">' + s.serieGentile + ': ' + streakLabel + ' restano</span>'
      + '<button type="button" class="px12 py8 text14 bold hero-dim" data-action="undo-bonifico">Annulla</button>'
      + '</div>';
  } else {
    heroActions = '<div class="hero-actions mt12">'
      + '<button type="button" class="pill btn-hero px12 py12 text16" data-action="bonifico">'
      + s.bonificoFatto + ' · <span class="num">' + eur(c.savedEff) + '</span></button>'
      + '<button type="button" class="pill surface px12 py12 text14" data-action="less-toggle">'
      + s.questoMeseMeno + '</button>'
      + '<button type="button" class="pill hero-dim px12 py12 text14" data-action="skip-cycle">'
      + s.saltaQuestoMese + '</button>'
      + '</div>'
      + '<p class="mt8 text13 hero-dim text-center">Un solo movimento, il giorno di paga. Poi spendi tranquillo</p>';
    if (ui.lessOpen) {
      heroActions += '<form data-form="less" class="mt12 flex flex-wrap items-end justify-center gap12" novalidate>'
        + '<label class="text14 semibold hero-dim text-center">Quanto metti da parte stavolta (€)'
        + '<input class="mt4 radius24 surface px16 py12 text18 bold num text-center" style="width:176px;display:block" '
        + 'data-fid="less-amount" data-bind="less-amount" inputmode="decimal" pattern="[0-9.,]*" '
        + 'maxlength="12" placeholder="100" value="' + esc(fieldVal('less-amount', ui.lessAmount)) + '"></label>'
        + '<button type="submit" class="pill btn-hero px16 py12">Fatto, anche così conta</button>'
        + (ui.lessError
          ? '<p class="wfull text14 semibold text-center" role="alert">' + esc(ui.lessError) + '</p>' : '')
        + '</form>';
    }
  }
  let adjustNote = '';
  if (c.adjust > 0) {
    const slip = c.savedMonthly > 0 ? c.adjust / c.savedMonthly : 0;
    const slipText = slip < 0.5
      ? 'l\'obiettivo slitta di poco'
      : 'l\'obiettivo slitta di circa ' + Math.max(1, Math.round(slip))
        + (Math.round(slip) === 1 ? ' stipendio' : ' stipendi');
    const funText = c.funEff >= c.amounts.fun - 0.5
      ? 'svaghi invariati a ' + eur(c.funEff)
      : 'svaghi ridotti a ' + eur(c.funEff);
    adjustNote = '<p class="mt12 text14 semibold hero-dim num text-center">Piano adattato per l\'imprevisto di '
      + eur(c.adjust) + ': metti da parte ' + eur(c.savedEff)
      + ' invece di ' + eur(c.savedMonthly) + ', ' + funText + ', ' + slipText + '. '
      + '<button type="button" class="underline bold hero-dim" data-action="undo-adjust">Annulla ricalcolo</button></p>';
  }
  const promessa = c.rest > 0
    ? s.pianoRegge
    : 'Le spese primarie coprono tutto lo stipendio: controlla i numeri in Stipendio';
  const hero = '<section class="hero radius24 mt12 p20">'
    + '<p class="kicker hero-dim text-center">' + s.heroKicker + '</p>'
    + '<p class="mt4 text14 semibold hero-dim num text-center">' + s.giornoDiPaga + ' ' + per.anchorDay
    + ' · ' + s.prossimoStipendio + ' ' + fmtDay(per.next)
    + ' · tra ' + per.daysLeft + (per.daysLeft === 1 ? ' giorno' : ' giorni') + '</p>'
    + '<div class="three-nums mt12">'
    + '<div class="three-num"><p class="kicker hero-dim">' + s.mettiDaParte + '</p>'
    + '<p class="three-value num hero-accent">' + eur(c.savedEff) + '</p>'
    + '<p class="mt4 text13 semibold hero-dim num">' + s.risparmio + ' ' + eur(c.pacEff)
    + ' · ' + s.emergenza + ' ' + eur(c.emergEff) + ' · ' + Math.round(c.savingsRate)
    + '% ' + s.delloStipendio + '</p></div>'
    + '<div class="three-num"><p class="kicker hero-dim">' + s.svaghi + '</p>'
    + '<p class="three-value num">' + eur(c.funEff) + '</p>'
    + '<p class="mt4 text13 semibold hero-dim num">≈ ' + eur(c.perWeek) + '/' + s.settimana + '</p></div>'
    + '<div class="three-num"><p class="kicker hero-dim">' + s.spesePrimarie + ' ' + s.giaCoperte + '</p>'
    + '<p class="three-value num hero-dim">' + eur(c.beniPrimari) + '</p>'
    + '<p class="mt4 text13 semibold hero-dim num">' + Math.round(c.fixedPct) + '% '
    + s.delloStipendio + '</p></div>'
    + '</div>'
    + '<p class="mt12 text14 bold text-center">' + promessa + '</p>'
    + adjustNote + heroActions
    + '</section>';

  /* Obiettivo principale: riga sottile in Dashboard */
  let goalCard = '';
  if (p) {
    const remaining = goalRemaining(p);
    const pct = goalPct(p);
    const others = state.goals.length - 1;
    let line = '<span class="num">' + eur(p.saved) + ' di ' + eur(p.target) + '</span>';
    if (!(p.target > 0)) {
      line += ' · scrivi quanto ti serve';
    } else if (remaining > 0) {
      line += ' · mancano <span class="num">' + eur(remaining) + '</span>';
      const paydays = paydaysForGoal(remaining, c);
      if (paydays != null && paydays > 0) {
        const eta = addMonthsClamp(per.start, paydays, per.anchorDay);
        line += ' · circa ' + paydays + (paydays === 1 ? ' stipendio' : ' stipendi')
          + ' · arrivo stimato ' + fmtMonth(eta);
      }
    } else {
      line += ' · obiettivo raggiunto 🎉';
    }
    if (others > 0) {
      line += ' · +' + others + (others === 1 ? ' altro obiettivo' : ' altri obiettivi');
    }
    goalCard = '<section class="card relative mt12 px16 py12">'
      + (remaining === 0 && p.target > 0 ? completedOverlay() : '')
      + '<div class="flex items-center gap12">'
      + '<div class="flex1 minw0">'
      + '<p class="display truncate text16 extrabold">' + esc(p.name || 'Obiettivo senza nome')
      + (p.date
        ? '<span class="ml8 text13 bold capitalize dim">entro ' + fmtMonthYear(p.date) + '</span>'
        : '')
      + '</p>'
      + '<p class="text13 semibold dim">' + line + '</p>'
      + '<div class="bar-sm"><div class="bar-fill" style="width:' + pct + '%"></div></div>'
      + '</div>'
      + '<span class="display num extrabold accent" style="font-size:24px">' + pct + '%</span>'
      + '<button type="button" class="pill surface2 px12 py8 text13 bold dim shrink0" '
      + 'data-action="view" data-view="obiettivi">' + s.tuttiObiettivi + '</button>'
      + '</div></section>';
  } else {
    goalCard = '<section class="card mt12 px16 py12 flex flex-wrap items-center gap12">'
      + '<div class="flex1 minw0"><p class="display text16 extrabold">Dai un nome al risparmio</p>'
      + '<p class="text13 dim">Un obiettivo con nome e data muove più di un numero</p></div>'
      + '<button type="button" class="pill btn-accent px16 py10 text14 shrink0" '
      + 'data-action="view" data-view="obiettivi">Aggiungi obiettivo →</button>'
      + '</section>';
  }

  /* Nella vita succede: riga compatta, form solo se aperto */
  let vita = '<section class="card mt12 px16 py12">'
    + '<div class="flex flex-wrap items-center gap12">'
    + '<div class="flex1 minw0"><h2 class="section-title">' + s.nellaVita + '</h2>'
    + '<p class="text13 dim">Imprevisto? <strong style="color:var(--text)">Il piano si adatta</strong>, '
    + 'prima si riduce il metti da parte, non gli svaghi</p></div>'
    + '<button type="button" class="pill px16 py10 shrink0 '
    + (ui.imprevistoOpen ? 'btn-accent' : 'surface2')
    + '" data-action="imprevisto-toggle" aria-expanded="' + ui.imprevistoOpen + '">'
    + s.imprevisto + '</button></div>';
  if (ui.imprevistoOpen) {
    vita += '<form data-form="imprevisto" class="mt12" novalidate>'
      + '<label class="field-label">Quanto costa l\'imprevisto (€)'
      + '<input class="mt4 wfull radius24 surface2 px16 py12 text18 bold num text-center" data-fid="imprevisto-amount" '
      + 'data-bind="imprevisto-amount" inputmode="decimal" pattern="[0-9.,]*" maxlength="12" '
      + 'placeholder="Es. caldaia 300" value="'
      + esc(fieldVal('imprevisto-amount', ui.imprevistoAmount)) + '"></label>'
      + '<p class="mt8 text13 dim text-center">Riduciamo prima quanto metti da parte questo mese, '
      + 'gli svaghi restano. L\'obiettivo slitta un po\', non salta</p>'
      + (ui.imprevistoError
        ? '<p class="error" role="alert">' + esc(ui.imprevistoError) + '</p>' : '')
      + '<button type="submit" class="mt12 wfull pill btn-accent px16 py12">Ricalcola il piano</button>'
      + '</form>';
  }
  vita += '</section>';

  /* Fine mese: riepilogo del ciclo e storico dei mesi sul dispositivo */
  const history = historyOf(state);
  const histTotal = history.reduce((a, x) => a + (Number(x.saved) || 0), 0);
  const histBonifici = history.filter((x) => x.bonifico).length;
  const visibleHist = ui.showAllHistory ? history : history.slice(0, 6);
  const histCell = (label: string, val: number, style?: string) => '<div class="minw0"><dt>' + label + '</dt>'
    + '<dd class="display num"' + (style ? ' style="' + style + '"' : '') + '>' + eur(val) + '</dd></div>';
  let historyHtml;
  if (history.length) {
    historyHtml = '<div class="mt16 border-t pt12">'
      + '<div class="flex flex-wrap items-baseline justify-between gap8">'
      + '<p class="kicker dim">' + s.storicoMesi + '</p>'
      + '<p class="text14 semibold dim num">' + s.totaleMesso
      + ' <strong class="accent">' + eur(histTotal) + '</strong> · ' + histBonifici
      + ' ' + s.bonificoFatto.toLowerCase() + ' ✓</p></div>'
      + '<div class="history-list">'
      + visibleHist.map((x) => {
          const esito = x.bonifico ? s.bonificoFatto + ' ✓'
            : x.skipped ? s.meseSaltato : s.nonRegistrato;
          return '<details class="history-item"><summary>'
            + '<span class="num semibold capitalize">' + fmtMonth(parseISODate(x.key)) + '</span>'
            + '<span class="num dim"><strong>' + eur(x.saved) + '</strong> '
            + (x.bonifico ? '<span class="accent">✓</span>'
              : x.skipped ? esc(s.meseSaltato.toLowerCase()) : '—')
            + ' <span class="history-chevron" aria-hidden="true">▾</span></span></summary>'
            + '<dl class="history-grid num">'
            + histCell(s.stipendio, x.salary)
            + histCell(s.spesePrimarie, x.fixed)
            + histCell(s.mettiDaParte, x.saved, 'color:var(--accent)')
            + histCell(s.svaghi, x.fun)
            + (x.bonus > 0 ? histCell(s.bonusFuori, x.bonus) : '')
            + '<div class="minw0"><dt>' + s.esito + '</dt><dd class="semibold">' + esito + '</dd></div>'
            + '</dl></details>';
        }).join('')
      + '</div>'
      + (history.length > 6
        ? '<button type="button" class="mt8 wfull pill surface2 px16 py12 text14 bold" data-action="history-toggle">'
          + (ui.showAllHistory ? s.mostraMeno : s.mostraTutti + ' (' + history.length + ')')
          + '</button>' : '')
      + '</div>';
  } else {
    historyHtml = '<p class="mt12 text14 dim">Il primo riepilogo si chiude a fine ciclo. '
      + 'Fai il bonifico il giorno di paga per iniziare la serie dei mesi di fila.</p>';
  }
  const fineMese = '<section class="mt20"><h2 class="section-title flex flex-wrap items-center gap12">'
    + s.fineCiclo
    + (streak > 0 ? '<span class="pill forest px12 py4 text13 extrabold accent num">' + streakLabel + '</span>' : '')
    + '</h2><div class="card mt8 p20">'
    + '<p class="num text15">Ciclo <strong>' + fmtDay(per.start) + ' – ' + fmtDay(per.end) + '</strong> '
    + '<span class="dim">· ' + per.daysLeft + (per.daysLeft === 1 ? ' giorno rimasto' : ' giorni rimasti')
    + ', ' + s.prossimoStipendio + ' ' + fmtDay(per.next) + '</span></p>'
    + '<p class="num mt8 text15">'
    + (entry && entry.bonifico
      ? 'Questo ciclo hai messo da parte <strong>' + eur(entry.saved) + '</strong> · svaghi '
        + eur(c.funEff) + ' · spese primarie già coperte'
      : entry && entry.skipped
        ? 'Questo mese saltiamo senza azzerare la serie · svaghi ' + eur(c.funEff)
          + ' · spese primarie già coperte'
        : 'Bonifico da fare: metti da parte <strong>' + eur(c.savedEff) + '</strong> · svaghi '
          + eur(c.funEff) + ' · spese primarie già coperte')
    + (entry && entry.bonus > 0 ? ' · bonus ' + eur(entry.bonus) + ' fuori dal calcolo mensile' : '')
    + '</p>' + historyHtml + '</div></section>';

  const reminder = (state.paydayReminder !== false && per.daysLeft === per.daysTotal
    && !needsSalaryCheck(state, c) && !(entry && (entry.bonifico || entry.skipped)))
    ? '<section class="card mt12 p20" role="status"><p class="display text18 extrabold">'
      + s.oggiGiornoDiPaga + '</p><p class="mt4 dim num">' + ss().paydayReminder + ': <strong>'
      + eur(c.savedEff) + '</strong> · ' + s.bonificoFatto + '</p></section>' : '';
  return cycleCard + reminder + hero + goalCard + vita + fineMese;
}

/* ------------------------------------------------------------------ */
/* Stipendio + donut                                                   */
/* ------------------------------------------------------------------ */
function donutSlices(c: Calc): DonutSlice[] {
  const s = t();
  return [
    { key: 'pac', label: s.risparmio, value: c.amounts.pac, color: 'var(--c-invest)' },
    { key: 'emergency', label: s.contoEmergenza, value: c.amounts.emergency, color: 'var(--c-emerg)' },
    { key: 'fun', label: s.svaghi, value: c.amounts.fun, color: 'var(--c-fun)' },
    { key: 'primari', label: s.beniPrimari, value: c.beniPrimari, color: 'var(--c-prim)' },
  ].filter((x) => x.value > 0);
}
function polar(r: number, a: number): [number, number] {
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
}
function pt(p: [number, number]): string { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }
function sectorPath(a0: number, a1: number): string {
  const rOut = 98; const rIn = 76; const gap = 0.024;
  const span = a1 - a0;
  if (span >= Math.PI * 2 - 0.001) {
    // Anello intero: due archi esterni + due interni.
    return 'M ' + pt(polar(rOut, 0)) + ' A ' + rOut + ' ' + rOut + ' 0 1 1 ' + pt(polar(rOut, Math.PI))
      + ' A ' + rOut + ' ' + rOut + ' 0 1 1 ' + pt(polar(rOut, 0))
      + ' M ' + pt(polar(rIn, 0)) + ' A ' + rIn + ' ' + rIn + ' 0 1 0 ' + pt(polar(rIn, Math.PI))
      + ' A ' + rIn + ' ' + rIn + ' 0 1 0 ' + pt(polar(rIn, 0)) + ' Z';
  }
  const shrink = Math.min(gap / 2, span / 4);
  const s0 = a0 + shrink; const s1 = a1 - shrink;
  const sSpan = s1 - s0;
  const cr = Math.min((rOut - rIn) / 2, sSpan * rIn / 2.2); // estremi smussati come il logo
  const doA = Math.min(cr / rOut, sSpan / 3);
  const diA = Math.min(cr / rIn, sSpan / 3);
  const large = sSpan - 2 * doA > Math.PI ? 1 : 0;
  const largeIn = sSpan - 2 * diA > Math.PI ? 1 : 0;
  return 'M ' + pt(polar(rOut, s0 + doA))
    + ' A ' + rOut + ' ' + rOut + ' 0 ' + large + ' 1 ' + pt(polar(rOut, s1 - doA))
    + ' Q ' + pt(polar(rOut, s1)) + ' ' + pt(polar(rOut - cr, s1))
    + ' L ' + pt(polar(rIn + cr, s1))
    + ' Q ' + pt(polar(rIn, s1)) + ' ' + pt(polar(rIn, s1 - diA))
    + ' A ' + rIn + ' ' + rIn + ' 0 ' + largeIn + ' 0 ' + pt(polar(rIn, s0 + diA))
    + ' Q ' + pt(polar(rIn, s0)) + ' ' + pt(polar(rIn + cr, s0))
    + ' L ' + pt(polar(rOut - cr, s0))
    + ' Q ' + pt(polar(rOut, s0)) + ' ' + pt(polar(rOut, s0 + doA))
    + ' Z';
}
function donutCenterHtml(slices: DonutSlice[]): string {
  const s = t();
  const sel = slices.find((x) => x.key === ui.donutSel) || null;
  if (sel) {
    const pctSalary = state.salary ? Math.round(sel.value / state.salary * 100) : 0;
    return '<span class="donut-center-label"><span class="dot" style="background:' + sel.color
      + '"></span>' + esc(sel.label) + '</span>'
      + '<span class="donut-center-value num" style="color:' + sel.color + '">' + eur(sel.value) + '</span>'
      + '<span class="donut-center-sub num">' + pctSalary + '% ' + s.delloStipendio + '</span>';
  }
  const sub = state.salaryDate
    ? 'ricevuto il ' + fmtDay(parseISODate(state.salaryDate))
    : 'accredito il ' + state.payday;
  return '<span class="donut-center-label">' + esc(s.stipendio) + '</span>'
    + '<span class="donut-center-value num">' + eur(state.salary) + '</span>'
    + '<span class="donut-center-sub">' + esc(sub) + '</span>';
}
function donutHtml(c: Calc): string {
  const s = t();
  const slices = donutSlices(c);
  const total = slices.reduce((a, x) => a + x.value, 0);
  let angle = 0;
  const paths = slices.map((x) => {
    const span = total ? x.value / total * Math.PI * 2 : 0;
    const d = sectorPath(angle, angle + span);
    angle += span;
    const pctSalary = state.salary ? Math.round(x.value / state.salary * 100) : 0;
    const isSel = ui.donutSel === x.key;
    const style = ui.donutSel
      ? (isSel ? 'filter:saturate(1.45) brightness(1.05)' : 'filter:saturate(.25);opacity:.45')
      : '';
    return '<path class="donut-slice" d="' + d + '" fill="' + x.color + '" style="' + style + '" '
      + 'tabindex="0" role="button" data-donut="' + x.key + '" data-fid="donut-' + x.key + '" '
      + 'aria-label="' + esc(x.label + ': ' + eur(x.value) + ', ' + pctSalary + '% ' + s.delloStipendio) + '"/>';
  }).join('');
  const sel = slices.find((x) => x.key === ui.donutSel) || null;
  const center = donutCenterHtml(slices);
  return '<div class="donut-wrap" data-donut-wrap>'
    + '<svg viewBox="0 0 200 200" role="group" aria-label="' + esc(s.stipendio) + '">' + paths + '</svg>'
    + '<div class="donut-center"><div class="donut-center-inner donut-center-anim" key="'
    + esc(sel ? sel.key : 'stipendio') + '">' + center + '</div></div></div>';
}

function bucketHtml(key: keyof Pct, label: string, color: string, amount: number, pct: number, forest: boolean): string {
  return '<section class="bucket ' + (forest ? 'forest' : 'surface') + '">'
    + '<h3><span class="dot12" style="background:' + color + '"></span>' + esc(label) + '</h3>'
    + '<p class="bucket-num num" data-bucket-amount="' + key + '" style="color:' + color + '">' + eur(amount) + '</p>'
    + '<span class="pct-pill num" data-bucket-pct="' + key + '">' + pct + '%</span>'
    + '<div class="slider-row mt12" style="color:' + color + '">'
    + '<button type="button" class="slider-btn" data-action="pct-step" data-key="' + key
    + '" data-delta="-1" data-fid="pct-step-' + key + '-minus" aria-label="Meno ' + esc(label) + '">−</button>'
    + '<input type="range" min="0" max="100" step="1" value="' + pct + '" '
    + 'style="--fill:' + pct + '%" data-slider="pct" data-key="' + key + '" data-fid="slider-' + key + '" '
    + 'aria-label="' + esc(label) + ', percentuale del resto">'
    + '<button type="button" class="slider-btn" data-action="pct-step" data-key="' + key
    + '" data-delta="1" data-fid="pct-step-' + key + '-plus" aria-label="Più ' + esc(label) + '">+</button>'
    + '</div>'
    + '<div class="bucket-foot"><label class="field-label text-center">Conto di destinazione'
    + '<input class="dest-input" data-fid="account-' + key + '" data-bind="account" data-key="' + key
    + '" maxlength="60" value="' + esc(fieldVal('account-' + key, state.accounts[key])) + '"></label></div>'
    + '</section>';
}

function stipendioHtml(): string {
  const s = t();
  const c = calc(state);
  const per = c.period;
  const dateValue = state.salaryDate || isoDate(per.start);

  const step1 = '<section class="mt12">'
    + '<h2 class="section-title flex items-center"><span class="step-badge">1</span>' + s.loStipendio + '</h2>'
    + '<div class="mt8 flex justify-center">' + donutHtml(c) + '</div>'
    + '<div class="stipendio-fields mt8">'
    + '<div class="grid2">'
    + '<label class="field-label text-center">Quanto ricevi (€)'
    + '<input class="input-sm mt4 wfull num text-center" data-fid="salary" data-bind="salary" inputmode="decimal" '
    + 'pattern="[0-9.,]*" maxlength="12" placeholder="0" value="'
    + esc(moneyVal('salary', state.salary)) + '"></label>'
    + '<label class="field-label text-center">Quando hai ricevuto lo stipendio'
    + '<input type="date" class="input-date mt4 text-center" data-fid="salary-date" data-bind="salary-date" '
    + 'max="' + todayISO() + '" value="' + esc(dateValue) + '"></label>'
    + '</div>'
    + '<p class="mt12 text14 num text-center">'
    + '<strong>Ciclo ' + fmtDay(per.start) + ' – ' + fmtDay(per.end) + '</strong> '
    + '<span class="dim">(' + per.daysTotal + ' giorni) · ' + s.prossimoStipendio + ' ' + fmtDay(per.next)
    + ', tra ' + per.daysLeft + (per.daysLeft === 1 ? ' giorno' : ' giorni') + '</span></p>'
    + '<p class="mt4 text13 dim text-center">Ogni ciclo la Dashboard chiede quanto è arrivato: '
    + 'bonus e tredicesima restano fuori dal calcolo mensile</p>'
    + (c.rest === 0 && state.salary > 0
      ? '<p class="mt8 text14 amber text-center">I beni primari coprono tutto lo stipendio: '
        + 'non resta nulla da ripartire. Controlla i numeri nella sezione 2</p>'
      : '')
    + '</div></section>';

  const biggest = (state.mandatory || []).reduce<Mandatory | null>(
    (best, m) => ((Number(m.amount) || 0) > (best ? Number(best.amount) || 0 : 0) ? m : best), null);
  const present: Record<string, boolean> = {};
  (state.mandatory || []).forEach((m) => { present[String(m.label).toLowerCase()] = true; });
  const chips = FIXED_PRESETS.filter((n) => !present[n.toLowerCase()]);

  const primari = '<section class="bucket surface bucket-wide">'
    + '<h3><span class="dot12" style="background:var(--c-prim)"></span>' + s.beniPrimari + '</h3>'
    + '<p class="bucket-num num dim">' + eur(c.beniPrimari) + '</p>'
    + '<div class="mt12 radius16 surface2 px16 py12 text15 num wfull">'
    + '<strong>' + Math.round(c.fixedPct) + '% dello stipendio</strong>'
    + ' · ' + eur(c.beniPrimari * 12) + '/anno'
    + (biggest && biggest.amount > 0
      ? ' · ' + esc(biggest.label) + ' ' + eur(biggest.amount) + '/mese = '
        + eur(biggest.amount * 12) + '/anno'
      : '')
    + '</div>'
    + '<div class="wfull text-left">'
    + '<h3 class="display bold text18 mt16" style="min-height:0">Aggiungi una spesa fissa</h3>'
    + (chips.length
      ? '<div class="mt12 flex flex-wrap gap8">'
        + chips.map((n) => '<button type="button" class="chip-sm" data-action="fixed-chip" '
          + 'data-name="' + esc(n) + '">' + esc(n) + '</button>').join('')
        + '</div>'
      : '')
    + '<form data-form="add-fixed" class="mt12 flex flex-wrap items-end gap8" novalidate>'
    + '<label class="field-label flex1" style="min-width:160px">Nome della spesa'
    + '<input class="input-sm mt4 wfull" style="padding:12px 16px;font-size:16px" data-fid="add-fixed-name" '
    + 'data-bind="add-fixed-name" maxlength="60" placeholder="Es. Affitto" value="'
    + esc(fieldVal('add-fixed-name', ui.addFixed.name)) + '"></label>'
    + '<label class="field-label" style="width:128px">€ al mese'
    + '<input class="input-sm mt4 wfull num text-right bold" style="padding:12px 16px" '
    + 'data-fid="add-fixed-amount" data-bind="add-fixed-amount" inputmode="decimal" pattern="[0-9.,]*" '
    + 'maxlength="12" placeholder="550" value="'
    + esc(fieldVal('add-fixed-amount', ui.addFixed.amount)) + '"></label>'
    + '<button type="submit" class="pill btn-accent px20 py12" data-fid="add-fixed-submit">+ Aggiungi spesa</button>'
    + (ui.addFixedError
      ? '<p class="error wfull" role="alert">' + esc(ui.addFixedError) + '</p>' : '')
    + '</form>'
    + ((state.mandatory || []).length === 0
      ? '<p class="mt16 text15 dim">Nessuna spesa fissa ancora: aggiungi la prima qui sopra, es. Affitto 550 €.</p>'
      : '<div class="mt20 flex items-center gap8 text13 bold uppercase ls-wide dim">'
        + '<span class="flex1">Le tue spese</span>'
        + '<span class="text-right" style="width:128px">€ al mese</span>'
        + '<span style="width:40px"></span></div>'
        + '<div class="mt8 space8">'
        + state.mandatory.map((m) =>
          '<div class="flex items-center gap8">'
          + '<input class="input-sm semibold flex1" style="min-width:112px;padding:12px 16px;font-size:16px" '
          + 'data-fid="mand-name-' + esc(m.id) + '" data-bind="mand-name" data-id="' + esc(m.id) + '" '
          + 'maxlength="60" placeholder="Es. Affitto" aria-label="Nome spesa" value="'
          + esc(fieldVal('mand-name-' + m.id, m.label)) + '">'
          + '<input class="input-sm num text-right bold" style="width:128px;padding:12px 16px" '
          + 'data-fid="mand-amount-' + esc(m.id) + '" data-bind="mand-amount" data-id="' + esc(m.id) + '" '
          + 'inputmode="decimal" pattern="[0-9.,]*" maxlength="12" placeholder="0" '
          + 'aria-label="' + esc(m.label) + ' (€ al mese)" value="'
          + esc(moneyVal('mand-amount-' + m.id, m.amount)) + '">'
          + '<button type="button" class="surface2 bold dim" '
          + 'style="width:44px;height:44px;border-radius:999px;flex-shrink:0" '
          + 'data-action="mand-remove" data-id="' + esc(m.id) + '" data-fid="mand-remove-' + esc(m.id) + '" '
          + 'aria-label="Rimuovi ' + esc(m.label) + '">✕</button>'
          + '</div>').join('')
        + '</div>')
    + '</div></section>';

  const step2 = '<section class="mt16">'
    + '<h2 class="section-title flex items-center"><span class="step-badge">2</span>' + s.quattroSezioni + '</h2>'
    + '<div class="buckets mt12">'
    + bucketHtml('pac', s.risparmio, 'var(--c-invest)', c.amounts.pac, state.pct.pac, false)
    + bucketHtml('emergency', s.contoEmergenza, 'var(--c-emerg)', c.amounts.emergency, state.pct.emergency, false)
    + bucketHtml('fun', s.svaghi, 'var(--c-fun)', c.amounts.fun, state.pct.fun, true)
    + primari
    + '</div></section>';

  return step1 + step2;
}

/* ------------------------------------------------------------------ */
/* Obiettivi                                                           */
/* ------------------------------------------------------------------ */
function goalDetailHtml(g: Goal, c: Calc): string {
  const s = t();
  const isPrimary = g.id === state.primaryGoalId;
  const remaining = goalRemaining(g);
  const completed = remaining === 0 && g.target > 0;
  let status;
  if (!(g.target > 0)) {
    status = 'Scrivi quanto ti serve';
  } else if (completed) {
    status = 'Obiettivo raggiunto';
  } else {
    status = 'Mancano ' + eur(remaining);
    if (isPrimary) {
      const paydays = paydaysForGoal(remaining, c);
      if (paydays != null) {
        status += ' · circa ' + paydays + (paydays === 1 ? ' stipendio' : ' stipendi');
      }
    }
  }
  const showEmergency = /emergenza/i.test(g.name) && c.beniPrimari > 0;
  let removeHtml;
  if (ui.confirmRemoveGoalId === g.id) {
    removeHtml = '<div class="mt16 flex flex-wrap items-center gap8">'
      + '<span class="semibold">Rimuovere «' + esc(g.name || 'Obiettivo senza nome') + '»?</span>'
      + '<button type="button" class="pill btn-accent px16 py8 text14" '
      + 'data-action="goal-remove-confirm" data-id="' + esc(g.id) + '">Sì, rimuovi</button>'
      + '<button type="button" class="pill px16 py8 text14 bold dim" '
      + 'data-action="goal-remove-cancel">Annulla</button></div>';
  } else {
    removeHtml = '<button type="button" class="mt16 pill px12 py8 text14 bold dim" '
      + 'data-action="goal-remove" data-id="' + esc(g.id) + '">Rimuovi obiettivo</button>';
  }
  return '<div class="mt12">'
    + '<div class="flex flex-wrap items-center gap8">'
    + (isPrimary
      ? '<span class="pill forest px12 py4 text12 extrabold accent">' + s.principale + '</span>'
      : '<button type="button" class="pill surface2 px12 py6 text12 bold dim" '
        + 'data-action="goal-primary" data-id="' + esc(g.id) + '">' + s.rendiPrincipale + '</button>')
    + (completed
      ? '<span class="pill forest px12 py4 text12 extrabold accent">' + s.completato + '</span>' : '')
    + '<span class="num text14 semibold dim">' + status + '</span>'
    + '</div>'
    + '<div class="mt16 space12">'
    + '<label class="field-label">Nome dell\'obiettivo'
    + '<input class="input2 mt4" data-fid="goal-name-' + esc(g.id) + '" data-bind="goal-name" '
    + 'data-id="' + esc(g.id) + '" maxlength="80" placeholder="Es. Vacanza a luglio" value="'
    + esc(fieldVal('goal-name-' + g.id, g.name)) + '"></label>'
    + '<div class="grid2">'
    + '<label class="field-label">Quanto ti serve (€)'
    + '<input class="input2 mt4 num" data-fid="goal-target-' + esc(g.id) + '" data-bind="goal-target" '
    + 'data-id="' + esc(g.id) + '" inputmode="decimal" pattern="[0-9.,]*" maxlength="12" '
    + 'placeholder="1.200" value="' + esc(moneyVal('goal-target-' + g.id, g.target)) + '"></label>'
    + '<label class="field-label">Entro quando'
    + '<input type="date" class="input2 mt4 text16" style="padding:12px 16px" '
    + 'data-fid="goal-date-' + esc(g.id) + '" data-bind="goal-date" data-id="' + esc(g.id) + '" '
    + 'min="' + todayISO() + '" value="' + esc(g.date ? g.date + '-01' : '') + '"></label>'
    + '</div>'
    + (showEmergency ? emergencyBoxHtml(c.beniPrimari, 'goal-use-emergency', g.id) : '')
    + '<label class="field-label">Già messo da parte (€)'
    + '<input class="input2 mt4 num" data-fid="goal-saved-' + esc(g.id) + '" data-bind="goal-saved" '
    + 'data-id="' + esc(g.id) + '" inputmode="decimal" pattern="[0-9.,]*" maxlength="12" '
    + 'placeholder="0" value="' + esc(moneyVal('goal-saved-' + g.id, g.saved)) + '"></label>'
    + '</div>'
    + removeHtml
    + '</div>';
}

function obiettiviHtml(): string {
  const s = t();
  const c = calc(state);
  const goals = sortedGoals(state);
  const totTarget = state.goals.reduce((a, g) => a + (Number(g.target) || 0), 0);
  const totSaved = state.goals.reduce((a, g) => a + (Number(g.saved) || 0), 0);
  const completedCount = state.goals.filter(
    (g) => g.target > 0 && goalRemaining(g) === 0).length;

  let hero = '<section class="hero radius24 mt12 p20">'
    + '<p class="kicker hero-dim">' + s.perCosa + '</p>';
  if (state.goals.length) {
    const pctTot = totTarget
      ? Math.round(Math.min(100, totSaved / totTarget * 100)) : 0;
    hero += '<p class="hero-num num hero-accent">' + pctTot + '%</p>'
      + '<p class="mt12 hero-dim num"><strong class="hero-text">' + eur(totSaved) + '</strong> / '
      + eur(totTarget) + ' · ' + state.goals.length
      + (state.goals.length === 1 ? ' obiettivo' : ' obiettivi')
      + (completedCount
        ? ' · ' + completedCount + (completedCount === 1 ? ' completato' : ' completati') + ' 🎉'
        : '')
      + '</p>';
  } else {
    hero += '<p class="mt12 hero-dim">«Vacanza a luglio: sei al 40%» muove più di un numero. '
      + 'Dai un nome e una data al risparmio: il piano si ricalcola da solo quando cambia qualcosa.</p>';
  }
  hero += '</section>';

  const list = '<div class="flex-col gap8">'
    + goals.map((g) => {
      const open = ui.openGoalId === g.id;
      const pct = goalPct(g);
      const completed = g.target > 0 && goalRemaining(g) === 0;
      return '<section class="card relative mt12 px20 py16">'
        + (open && completed ? completedOverlay() : '')
        + '<button type="button" class="wfull flex items-center gap12 text-left" '
        + 'data-action="goal-toggle" data-id="' + esc(g.id) + '" aria-expanded="' + open + '">'
        + '<span class="flex1 minw0">'
        + '<span class="display block truncate text18 extrabold">'
        + esc(g.name || 'Obiettivo senza nome')
        + (completed ? ' <span class="accent">✓</span>' : '')
        + '</span>'
        + '<span class="num block text14 semibold dim">' + eur(g.saved) + ' / ' + eur(g.target)
        + (g.date ? ' · <span class="capitalize">entro ' + fmtMonthYear(g.date) + '</span>' : '')
        + '</span></span>'
        + '<span class="display num extrabold accent" style="font-size:24px">' + pct + '%</span>'
        + '<span class="text18 bold dim">' + (open ? '▴' : '▾') + '</span>'
        + '</button>'
        + '<div class="bar-sm"><div class="bar-fill" style="width:' + pct + '%"></div></div>'
        + (open ? goalDetailHtml(g, c) : '')
        + '</section>';
    }).join('')
    + '</div>';

  const ng = ui.newGoal;
  const showNote = /emergenza/i.test(ng.name) && c.beniPrimari > 0;
  const nuovo = '<section class="card mt12 p20">'
    + '<h2 class="section-title">' + s.nuovoObiettivo + '</h2>'
    + '<div class="mt16 flex flex-wrap gap8">'
    + GOAL_PRESETS.map((n) =>
      '<button type="button" class="chip2' + (ng.name === n ? ' sel' : '')
      + '" data-action="new-goal-preset" data-name="' + esc(n) + '">' + esc(n) + '</button>').join('')
    + '</div>'
    + '<form data-form="new-goal" class="mt16 space12" novalidate>'
    + '<label class="field-label">Nome del nuovo obiettivo'
    + '<input class="input2 mt4" data-fid="new-goal-name" data-bind="new-goal-name" maxlength="80" '
    + 'placeholder="Es. Vacanza a luglio" value="'
    + esc(fieldVal('new-goal-name', ng.name)) + '"></label>'
    + '<div class="grid2">'
    + '<label class="field-label">Quanto ti serve (€)'
    + '<input class="input2 mt4 num" data-fid="new-goal-target" data-bind="new-goal-target" '
    + 'inputmode="decimal" pattern="[0-9.,]*" maxlength="12" placeholder="1.200" value="'
    + esc(fieldVal('new-goal-target', ng.target)) + '"></label>'
    + '<label class="field-label">Entro quando'
    + '<input type="date" class="input2 mt4 text16" style="padding:12px 16px" '
    + 'data-fid="new-goal-date" data-bind="new-goal-date" min="' + todayISO() + '" value="'
    + esc(ng.date ? ng.date + '-01' : '') + '"></label>'
    + '</div>'
    + (showNote
      ? '<p class="num text14 semibold dim">Consigliato: almeno 3 mesi di spese primarie, cioè '
        + eur(c.beniPrimari * 3) + ' (3 × ' + eur(c.beniPrimari) + ').</p>'
      : '')
    + (ui.newGoalError
      ? '<p class="text14 semibold amber" role="alert">' + esc(ui.newGoalError) + '</p>' : '')
    + '<button type="submit" class="wfull pill btn-accent px20 py14">' + s.aggiungiObiettivo + '</button>'
    + '</form></section>';

  return hero + list + nuovo;
}

/* ------------------------------------------------------------------ */
/* Impostazioni                                                        */
/* ------------------------------------------------------------------ */
/* Segnalazione supporto: preparata sul dispositivo, senza importi e
   senza invio automatico. */
function supportCategoryLabel() {
  const x = ss();
  return ui.supportCategory === 'idea' ? x.categoryIdea
    : ui.supportCategory === 'altro' ? x.categoryOther : x.categoryBug;
}
function buildSupportReport() {
  const x = ss();
  return [
    'EasyBudget — ' + x.reportProblem,
    x.version + ': ' + APP_VERSION,
    t().lingua + ': ' + state.lang,
    x.theme + ': ' + themePreference,
    x.reportCategory + ': ' + supportCategoryLabel(),
    '',
    ui.supportText.trim(),
  ].join('\n');
}
function validateSupportReport() {
  if (ui.supportText.trim().length >= 3) { ui.supportError = ''; return true; }
  ui.supportMsg = '';
  ui.supportError = ss().reportError;
  return false;
}

/* Impostazioni complete: Pratico / Tecnico e dati / Legale */
function impostazioniHtml() {
  const s = t();
  const x = ss();
  const c = calc(state);
  const per = c.period;
  const segBtn = (action, attr, val, label, active) =>
    '<button type="button" class="flex1 pill px12 py12 ' + (active ? 'btn-accent' : 'surface2 dim')
    + '" data-action="' + action + '" data-' + attr + '="' + val + '" aria-pressed="' + active + '">'
    + label + '</button>';

  const pratico = '<h2 class="section-title mt12">' + x.practical + '</h2>'
    + '<section class="card mt8 p20"><h3 class="section-title">' + s.chiSei + '</h3>'
    + '<div class="mt16 flex flex-wrap gap8" role="group" aria-label="' + esc(s.chiSei) + '">'
    + PROFILES.map((p) => segBtn('profile', 'profile', p.id, p.label, state.profile === p.id)).join('')
    + '</div>'
    + '<label class="field-label mt20">' + x.lastSalary
    + '<input type="date" class="input2 mt4 num" data-fid="settings-salary-date" '
    + 'data-bind="settings-salary-date" max="' + todayISO() + '" value="'
    + esc(state.salaryDate || isoDate(per.start)) + '"></label>'
    + '<p class="mt8 text14 dim num">' + x.lastSalaryHelp + ' <strong>'
    + s.prossimoStipendio + ' ' + fmtDay(per.next) + '</strong>.</p>'
    + '<div class="grid2 mt16">'
    + '<button type="button" class="pill surface2 px16 py12" data-action="view" data-view="stipendio">'
    + x.editExpenses + ' →</button>'
    + '<button type="button" class="pill surface2 px16 py12" data-action="view" data-view="obiettivi">'
    + x.editGoal + ' →</button></div></section>'

    + '<section class="card mt12 p20"><h3 class="section-title">' + x.appearanceLanguage + '</h3>'
    + '<p class="field-label mt16">' + s.lingua + '</p>'
    + '<div class="mt8 flex gap8" role="group" aria-label="' + esc(s.lingua) + '">'
    + segBtn('lang', 'lang', 'it', 'Italiano', state.lang === 'it')
    + segBtn('lang', 'lang', 'en', 'English', state.lang === 'en')
    + '</div>'
    + '<p class="field-label mt20">' + x.theme + '</p>'
    + '<div class="mt8 flex gap8" role="group" aria-label="' + esc(x.theme) + '">'
    + segBtn('theme-pref', 'theme', 'light', x.light, themePreference === 'light')
    + segBtn('theme-pref', 'theme', 'dark', x.dark, themePreference === 'dark')
    + segBtn('theme-pref', 'theme', 'system', x.system, themePreference === 'system')
    + '</div>'
    + '<p class="field-label mt20">' + x.numberFormat + '</p>'
    + '<div class="mt8 grid3 gap8" role="group" aria-label="' + esc(x.numberFormat) + '">'
    + [['auto', x.auto, locale()], ['it', 'Italiano', 'it-IT'], ['en', 'English', 'en-US']]
      .map(([k, label, loc]) => {
        const preview = new Intl.NumberFormat(loc, {
          style: 'currency', currency: 'EUR', maximumFractionDigits: 0,
        }).format(1234);
        return '<button type="button" class="pill px12 py12 '
          + (state.numberFormat === k ? 'btn-accent' : 'surface2 dim')
          + '" data-action="number-format" data-format="' + k + '" aria-pressed="'
          + (state.numberFormat === k) + '"><span class="block">' + label + '</span>'
          + '<span class="block text12 num">' + preview + '</span></button>';
      }).join('')
    + '</div></section>'

    + '<section class="card mt12 p20"><h3 class="section-title">' + x.reminders + '</h3>'
    + '<button type="button" role="switch" aria-checked="' + (state.paydayReminder !== false)
    + '" aria-label="' + esc(x.paydayReminder) + '" data-action="payday-reminder" '
    + 'class="mt16 wfull flex items-center justify-between gap12 radius24 surface2 px16 py12 text-left bold">'
    + '<span>' + x.paydayReminder + '</span>'
    + '<span class="switch' + (state.paydayReminder !== false ? ' on' : '') + '" aria-hidden="true">'
    + '<span class="switch-dot"></span></span></button>'
    + '<p class="mt8 text14 dim">' + x.paydayReminderHelp + ' '
    + (typeof Notification === 'undefined' ? x.notificationUnavailable
      : Notification.permission === 'granted' ? x.notificationGranted
      : Notification.permission === 'denied' ? x.notificationDenied
      : x.notificationDefault)
    + '</p></section>';

  let datiActions = '<div class="mt12 flex-col gap8">'
    + '<button type="button" class="wfull pill surface2 px16 py12" data-action="export">'
    + s.esportaDati + '</button>'
    + '<label class="wfull pill surface2 px16 py12 text-center block" style="cursor:pointer">'
    + x.importBackup
    + '<input type="file" class="file-input" data-fid="import-file" data-import-file="1" '
    + 'accept="application/json,.json" aria-label="' + esc(x.importBackup) + '"></label>'
    + '<button type="button" class="wfull pill surface2 px16 py12" data-action="redo">'
    + s.rifaiPrimo + '</button>'
    + '<button type="button" class="wfull pill px16 py12 dim" data-action="wipe">'
    + s.cancellaTutto + '</button></div>'
    + (ui.settingsMsg
      ? '<p class="mt12 text14 semibold accent" role="status">' + esc(ui.settingsMsg) + '</p>' : '')
    + (ui.settingsError
      ? '<p class="error" role="alert">' + esc(ui.settingsError) + '</p>' : '');
  if (ui.settingsConfirm === 'redo') {
    datiActions += '<div class="mt16">'
      + '<p class="semibold">Rifai il percorso guidato? I dati restano, li ritrovi precompilati.</p>'
      + '<div class="mt12 flex gap8">'
      + '<button type="button" class="flex1 pill btn-accent py14" data-action="redo-confirm">Sì, rifai</button>'
      + '<button type="button" class="flex1 pill surface2 dim py14" data-action="settings-cancel">Annulla</button>'
      + '</div></div>';
  } else if (ui.settingsConfirm === 'wipe') {
    datiActions += '<div class="mt16">'
      + '<p class="semibold">Cancelli stipendio, spese, obiettivi e storico dei cicli. '
      + 'Non si può tornare indietro.</p>'
      + '<div class="mt12 flex gap8">'
      + '<button type="button" class="flex1 pill btn-accent py14" data-action="wipe-confirm">Sì, cancella tutto</button>'
      + '<button type="button" class="flex1 pill surface2 dim py14" data-action="settings-cancel">Annulla</button>'
      + '</div></div>';
  }

  const tecnico = '<h2 class="section-title mt20">' + x.technical + '</h2>'
    + '<section class="card mt8 p20"><h3 class="section-title">' + s.primoAccessoDati + '</h3>'
    + '<p class="mt4 dim">EasyBudget è <strong>gratuito e senza login</strong>: '
    + 'niente registrazione prima del valore, i tuoi numeri restano sul tuo telefono. '
    + 'Esporta un backup per non perderli cambiando dispositivo.</p>'
    + '<p class="mt8 text14 semibold dim">' + x.accountNone + '</p>'
    + datiActions + '</section>'

    + '<section class="card mt12 p20">'
    + '<div class="flex flex-wrap items-baseline justify-between gap8">'
    + '<h3 class="section-title">' + x.supportVersion + '</h3>'
    + '<p class="text14 semibold dim num">' + x.version + ' <strong>' + APP_VERSION + '</strong></p></div>'
    + '<h4 class="mt16 text18 extrabold">' + x.reportProblem + '</h4>'
    + '<p class="mt4 text14 dim">' + x.reportHelp + '</p>'
    + '<form data-form="support-report" class="mt12 space12" novalidate>'
    + '<label class="field-label">' + x.reportCategory
    + '<select class="input2 mt4 wfull" data-fid="support-category" data-bind="support-category">'
    + [['problema', x.categoryBug], ['idea', x.categoryIdea], ['altro', x.categoryOther]]
      .map(([v, label]) => '<option value="' + v + '"'
        + (ui.supportCategory === v ? ' selected' : '') + '>' + label + '</option>').join('')
    + '</select></label>'
    + '<label class="field-label">' + x.reportDescription
    + '<textarea class="input2 mt4 wfull support-text" data-fid="support-text" data-bind="support-text" '
    + 'maxlength="2000" placeholder="' + esc(x.reportPlaceholder) + '">'
    + esc(ui.supportText) + '</textarea></label>'
    + (ui.supportError ? '<p class="error" role="alert">' + esc(ui.supportError) + '</p>' : '')
    + (ui.supportMsg ? '<p class="text14 semibold dim" role="status">' + esc(ui.supportMsg) + '</p>' : '')
    + '<div class="grid2">'
    + '<button type="submit" class="pill btn-accent px16 py12">' + x.downloadReport + '</button>'
    + '<button type="button" class="pill surface2 px16 py12" data-action="support-copy">'
    + x.copyReport + '</button></div></form></section>';

  const legalItems = [
    [x.privacy, x.privacyBody], [x.terms, x.termsBody], [x.cookies, x.cookiesBody],
    [x.dataDeletion, x.dataBody], [x.financialDisclaimer, x.disclaimerBody],
    [x.ownerContact, x.ownerBody],
  ];
  const legale = '<h2 class="section-title mt20">' + x.legal + '</h2>'
    + '<section class="card mt8 p20"><p class="dim">' + x.legalIntro + '</p>'
    + '<div class="legal-list">'
    + legalItems.map(([title, body]) =>
        '<details class="legal-item"><summary><span>' + title + '</span>'
        + '<span class="legal-plus" aria-hidden="true">+</span></summary>'
        + '<div class="legal-body">'
        + body.split('\n\n').map((p) => '<p>' + esc(p) + '</p>').join('')
        + '</div></details>').join('')
    + '</div><p class="mt12 text12 dim">' + x.legalUpdated + '</p></section>';

  return pratico + tecnico + legale;
}

/* -+ */
/* Slider (aggiornamento DOM durante il trascinamento, render a fine)  */
/* ------------------------------------------------------------------ */
function updateObSliderDom(): void {
  const d = obDerived();
  const set = (sel: string, txt: string): void => {
    const el = document.querySelector(sel) as HTMLElement | null;
    if (el) el.textContent = txt;
  };
  set('[data-ob-saved]', eur(d.obSaved));
  set('[data-ob-sub]', ui.ob.saveShare + '% del resto (' + eur(d.obRest)
    + ') · Risparmio ' + eur(d.obPac) + ' · Conto emergenza ' + eur(d.obEmerg));
  set('[data-ob-card-saved]', eur(d.obSaved));
  set('[data-ob-card-fun]', eur(d.obFun));
  set('[data-ob-card-fixed]', eur(d.obFixed));
  const slider = document.querySelector('[data-slider="ob-share"]') as HTMLInputElement | null;
  if (slider) {
    slider.value = ui.ob.saveShare;
    slider.style.setProperty('--fill', ui.ob.saveShare + '%');
  }
}
function updateBucketDom(): void {
  const c = calc(state);
  const amounts: Record<string, number> = { pac: c.amounts.pac, emergency: c.amounts.emergency, fun: c.amounts.fun };
  (['pac', 'emergency', 'fun'] as (keyof Pct)[]).forEach((key) => {
    const amt = document.querySelector('[data-bucket-amount="' + key + '"]') as HTMLElement | null;
    if (amt) amt.textContent = eur(amounts[key]);
    const pill = document.querySelector('[data-bucket-pct="' + key + '"]') as HTMLElement | null;
    if (pill) pill.textContent = state.pct[key] + '%';
    const slider = document.querySelector('[data-slider="pct"][data-key="' + key + '"]') as HTMLInputElement | null;
    if (slider) {
      slider.value = state.pct[key];
      slider.style.setProperty('--fill', state.pct[key] + '%');
    }
  });
  // Donut: ridisegna le fette se il numero non cambia.
  const slices = donutSlices(c);
  const paths = document.querySelectorAll('.donut-slice');
  if (paths.length === slices.length) {
    const total = slices.reduce((a, x) => a + x.value, 0);
    let angle = 0;
    slices.forEach((x, i) => {
      const span = total ? x.value / total * Math.PI * 2 : 0;
      paths[i].setAttribute('d', sectorPath(angle, angle + span));
      paths[i].setAttribute('fill', x.color);
      angle += span;
    });
  }
  updateDonutDom();
}
function setPctLive(key: keyof Pct, val: number): void {
  state.pct = adjustPct(state.pct, key, val);
  save();
  updateBucketDom();
}
function bindSliders(): void {
  document.querySelectorAll('[data-slider]').forEach((sliderEl) => {
    const slider = sliderEl as HTMLInputElement;
    const kind = slider.dataset.slider;
    slider.style.setProperty('--fill', slider.value + '%');
    if (kind === 'ob-share') {
      slider.addEventListener('input', () => {
        ui.ob.shareTouched = true;
        ui.ob.saveShare = clamp(Math.round(Number(slider.value)), 0, 100);
        updateObSliderDom();
      });
      slider.addEventListener('change', () => render());
      return;
    }
    const key = slider.dataset.key as keyof Pct;
    // Tastiera nativa: input senza puntatore.
    slider.addEventListener('input', () => {
      if (slider.dataset.dragging) return;
      setPctLive(key, Number(slider.value));
    });
    slider.addEventListener('change', () => { if (!slider.dataset.dragging) render(); });
    // Trascinamento custom: 6px = 1% dal punto di partenza, niente salto.
    slider.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      slider.focus();
      const rect = slider.getBoundingClientRect();
      const thumbX = rect.left + (state.pct[key] / 100) * rect.width;
      const startX = e.clientX;
      const startVal = state.pct[key];
      let moved = false;
      slider.dataset.dragging = '1';
      try { slider.setPointerCapture(e.pointerId); } catch (err) { /* mouse */ }
      const onMove = (ev: PointerEvent): void => {
        const dx = ev.clientX - startX;
        if (Math.abs(dx) > 2) moved = true;
        if (moved) setPctLive(key, startVal + dx / 6);
      };
      const onUp = (ev: PointerEvent): void => {
        slider.removeEventListener('pointermove', onMove);
        slider.removeEventListener('pointerup', onUp);
        slider.removeEventListener('pointercancel', onUp);
        delete slider.dataset.dragging;
        if (!moved && Math.abs(ev.clientX - thumbX) > 12) {
          // Click lontano dal thumb: ±1% dal lato cliccato.
          setPctLive(key, startVal + (ev.clientX > thumbX ? 1 : -1));
        }
        render();
      };
      slider.addEventListener('pointermove', onMove);
      slider.addEventListener('pointerup', onUp);
      slider.addEventListener('pointercancel', onUp);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Donut: selezione con puntatore, hover, focus, click                 */
/* ------------------------------------------------------------------ */
function updateDonutDom(): void {
  // Hover/touch/focus donut: aggiorna SOLO fette e centro, in-place.
  // Mai render(): ricreerebbe .fade-page e farebbe ripartire la
  // transizione di tutta la pagina (bug segnalato da Alessio).
  const wrap = document.querySelector('[data-donut-wrap]');
  if (!wrap) return;
  const slices = donutSlices(calc(state));
  const byKey: Record<string, ReturnType<typeof donutSlices>[number]> = {};
  slices.forEach((x) => { byKey[x.key] = x; });
  wrap.querySelectorAll<SVGPathElement>('.donut-slice').forEach((path) => {
    const key = path.dataset.donut;
    const isSel = ui.donutSel === key;
    path.style.filter = ui.donutSel
      ? (isSel ? 'saturate(1.45) brightness(1.05)' : 'saturate(.25)')
      : '';
    path.style.opacity = ui.donutSel && !isSel ? '.45' : '';
    const x = byKey[key];
    if (x) {
      const pctSalary = state.salary ? Math.round(x.value / state.salary * 100) : 0;
      path.setAttribute('aria-label',
        x.label + ': ' + eur(x.value) + ', ' + pctSalary + '% ' + t().delloStipendio);
    }
  });
  const inner = wrap.querySelector<HTMLElement>('.donut-center-inner');
  if (inner) {
    inner.innerHTML = donutCenterHtml(slices);
    inner.setAttribute('key', ui.donutSel || 'stipendio');
    // Riavvia solo la piccola animazione del centro, non della pagina.
    inner.classList.remove('donut-center-anim');
    void inner.offsetWidth;
    inner.classList.add('donut-center-anim');
  }
}
function setDonutSel(key: string | null): void {
  if (ui.donutSel === key) return;
  ui.donutSel = key;
  updateDonutDom();
}
function donutPointer(e: PointerEvent): void {
  const wrap = (e.target as HTMLElement).closest('[data-donut-wrap]') as HTMLElement | null;
  if (!wrap) return;
  const rect = wrap.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * 2 - 1;
  const y = (e.clientY - rect.top) / rect.height * 2 - 1;
  const r = Math.sqrt(x * x + y * y);
  if (r < 0.78 || r > 1.0) { setDonutSel(null); return; }
  let angle = Math.atan2(x, -y);
  if (angle < 0) angle += Math.PI * 2;
  const slices = donutSlices(calc(state));
  const total = slices.reduce((a, s2) => a + s2.value, 0);
  if (!total) return;
  let acc = 0;
  for (const sl of slices) {
    const span = sl.value / total * Math.PI * 2;
    if (angle >= acc && angle < acc + span) { setDonutSel(sl.key); return; }
    acc += span;
  }
}
document.addEventListener('pointerdown', donutPointer);
document.addEventListener('pointermove', (e: PointerEvent) => {
  if (e.pointerType === 'mouse' || e.buttons) donutPointer(e);
});
document.addEventListener('mouseout', (e: MouseEvent) => {
  const wrap = (e.target as HTMLElement).closest('[data-donut-wrap]') as HTMLElement | null;
  if (wrap && !wrap.contains(e.relatedTarget as Node | null)) setDonutSel(null);
});
document.addEventListener('focusin', (e: FocusEvent) => {
  const target = e.target as HTMLElement;
  if (target.dataset && target.dataset.donut) setDonutSel(target.dataset.donut);
});
document.addEventListener('focusout', (e: FocusEvent) => {
  const target = e.target as HTMLElement;
  const related = e.relatedTarget as HTMLElement | null;
  if (target.dataset && target.dataset.donut
    && !(related && related.dataset && related.dataset.donut)) {
    ui.noFocusRestore = true; // Tab via dal donut: non rubare il focus indietro
    setDonutSel(null);
  }
});
document.addEventListener('keydown', (e: KeyboardEvent) => {
  const el = e.target as HTMLElement;
  if (el.dataset && el.dataset.donut && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    setDonutSel(el.dataset.donut);
  }
  if (el.dataset && (el.dataset.bind === 'ob-add-name' || el.dataset.bind === 'ob-add-amount')
    && e.key === 'Enter') {
    e.preventDefault();
    obAddExpense();
  }
});

/* ------------------------------------------------------------------ */
/* Onboarding: azioni                                                  */
/* ------------------------------------------------------------------ */
function obAddExpense(): void {
  const ob = ui.ob;
  const name = ob.addName.trim();
  if (!name) { ob.error = 'Dai un nome alla spesa da aggiungere, es. Palestra.'; render(); return; }
  if (ob.expenses.some((r) => r.label.toLowerCase() === name.toLowerCase())) {
    ob.error = '"' + name + '" c\'è già nella lista.';
    render(); return;
  }
  ob.expenses.push({ label: name, amount: ob.addAmount, custom: true });
  ob.addName = ''; ob.addAmount = ''; ob.error = '';
  ui.rawFocus = null;
  render();
}
function obNext(): void {
  const ob = ui.ob;
  const d = obDerived();
  ob.error = '';
  if (ob.step === 0) {
    if (!ob.profile) { ob.error = 'Scegli una delle tre opzioni.'; render(); return; }
    ob.expenses = buildObExpenses(ob.profile, ob.expenses);
    ob.step = 1; ui.autofocus = true;
  } else if (ob.step === 1) {
    if (!(d.obAmount > 0) || d.obAmount > 1000000) {
      ob.error = 'Scrivi quanto entra, es. 2.000.'; render(); return;
    }
    ob.step = 2; ui.autofocus = true;
  } else if (ob.step === 2) {
    if (!validISODate(ob.salaryDate)) { ob.error = 'Scegli il giorno di paga.'; render(); return; }
    if (ob.salaryDate > todayISO()) {
      ob.error = 'La data non può essere nel futuro: quando l\'hai ricevuto davvero?';
      render(); return;
    }
    ob.step = 3;
  } else if (ob.step === 3) {
    if (d.obFixed >= d.obAmount) {
      ob.error = 'Le spese fisse coprono tutto quello che entra: controlla i numeri.';
      render(); return;
    }
    ob.step = 4;
  } else if (ob.step === 4) {
    const name = ob.goalName.trim();
    const target = parseAmount(ob.goalTarget);
    if (ob.goalDate && (!validGoalMonth(ob.goalDate) || ob.goalDate < todayISO().slice(0, 7))) {
      ob.error = 'La data dell\'obiettivo non può essere nel passato.';
      render(); return;
    }
    if ((name && !(target > 0)) || (!name && target > 0)) {
      ob.error = 'Dai un nome all\'obiettivo e scrivi quanto ti serve, oppure salta.';
      render(); return;
    }
    if (target > 0 && ob.goalDate && d.obRest > 0 && !ob.shareTouched) {
      const now = new Date();
      const parts = ob.goalDate.split('-').map(Number);
      const months = Math.max(1, (parts[0] - now.getFullYear()) * 12
        + (parts[1] - 1 - now.getMonth()) + 1);
      const needed = Math.max(0, target - parseAmount(ob.goalSaved)) / months;
      ob.saveShare = clamp(Math.round(needed / d.obRest * 100), 0, 60);
    }
    ob.step = 5;
  } else {
    obFinish();
    return;
  }
  ui.rawFocus = null;
  render();
}
function slugId(label: string): string {
  return 'm-' + String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
function obFinish(): void {
  const ob = ui.ob;
  const d = obDerived();
  const oldPrimary = primaryGoal(state);
  const others = state.goals.filter((g) => !oldPrimary || g.id !== oldPrimary.id);
  const name = ob.goalName.trim();
  const target = parseAmount(ob.goalTarget);
  const saved = clamp(parseAmount(ob.goalSaved), 0, 10000000);

  state.profile = ob.profile;
  state.salary = d.obAmount;
  state.salaryDate = ob.salaryDate || null;
  state.payday = ob.salaryDate ? parseISODate(ob.salaryDate).getDate() : state.payday;
  const usedSlug: Record<string, boolean> = {};
  state.mandatory = ob.expenses
    .filter((r) => parseAmount(r.amount) > 0)
    .map((r) => {
      let id = slugId(r.label);
      if (id === 'm-' || usedSlug[id]) id = uniqueId('m-', usedSlug);
      else usedSlug[id] = true;
      return {
        id,
        label: r.label,
        amount: clamp(parseAmount(r.amount), 0, 1000000),
      };
    });
  const pacPct = Math.round(ob.saveShare * ob.pacRatio);
  state.pct = {
    fun: 100 - ob.saveShare,
    pac: pacPct,
    emergency: ob.saveShare - pacPct,
  };
  if (name && target > 0) {
    const main = {
      id: oldPrimary ? oldPrimary.id : 'obiettivo-principale',
      name,
      target: clamp(target, 0, 10000000),
      saved,
      date: ob.goalDate || null,
      createdAt: oldPrimary ? oldPrimary.createdAt : Date.now(),
    };
    state.goals = [main].concat(others);
    state.primaryGoalId = main.id;
    syncGoalMirror(state);
  } else {
    // Saltare/cancellare i campi non cancella un obiettivo già esistente:
    // si rimuove dalla sezione Obiettivi, con conferma.
    state.goals = oldPrimary ? [oldPrimary].concat(others) : others;
    state.primaryGoalId = oldPrimary ? oldPrimary.id
      : (others.length ? sortedGoals(state)[0].id : null);
    syncGoalMirror(state);
    if (!state.goals.length) {
      state.goal = { name: '', target: 0, saved, date: null };
    }
  }
  state.onboarded = true;
  state.flowVersion = 4;
  state.salaryConfirmedPeriod = periodOf(state).key;
  ui.ob = null as unknown as ObDraft;
  ui.view = 'dashboard';
  ui.welcomeMonthly = false;
  ui.welcome = 'open';
  ui.rawFocus = null;
  save();
  render();
}

/* Import backup: legge il JSON esportato, lo sanitizza come lo stato
   salvato e sostituisce tutto solo se il file è davvero un backup. */
function importBackupText(text: string): void {
  let parsed: any = null;
  try { parsed = JSON.parse(text); } catch (e) { parsed = null; }
  const looksLikeBackup = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    && 'salary' in parsed && 'pct' in parsed && 'mandatory' in parsed;
  if (!looksLikeBackup) {
    ui.settingsMsg = '';
    ui.settingsError = 'Questo file non sembra un backup EasyBudget: i tuoi dati restano come sono.';
    render();
    return;
  }
  state = migrate(Object.assign(cloneDefault(), parsed));
  ui.view = 'impostazioni';
  ui.ob = null as unknown as ObDraft;
  ui.lessOpen = false; ui.lessAmount = ''; ui.lessError = '';
  ui.cycleAmount = null; ui.cycleBonus = ''; ui.cycleError = '';
  ui.imprevistoOpen = false; ui.imprevistoAmount = ''; ui.imprevistoError = '';
  ui.openGoalId = null; ui.confirmRemoveGoalId = null;
  ui.settingsConfirm = null; ui.donutSel = null; ui.rawFocus = null;
  ui.settingsError = '';
  ui.salaryDismissed = null; ui.welcome = 'hidden';
  ui.settingsMsg = 'Backup importato: i tuoi dati sono di nuovo qui.';
  saveNow();
  render();
}
function handleImportFile(file: File | null | undefined): void {
  if (!file) return;
  const fail = (): void => {
    ui.settingsMsg = '';
    ui.settingsError = 'Non riesco a leggere il file: riprova con il backup esportato da EasyBudget.';
    render();
  };
  if (typeof file.text === 'function') {
    file.text().then(importBackupText, fail);
  } else if (typeof FileReader !== 'undefined') {
    const reader = new FileReader();
    reader.onload = () => importBackupText(String(reader.result || ''));
    reader.onerror = fail;
    reader.readAsText(file);
  } else {
    fail();
  }
}

/* ------------------------------------------------------------------ */
/* Click                                                               */
/* ------------------------------------------------------------------ */
document.addEventListener('click', (e: MouseEvent) => {
  const btn = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
  if (!btn) return;
  const action = btn.dataset.action;
  if (action !== 'theme') ui.rawFocus = null;

  switch (action) {
    case 'theme': toggleTheme(); break;
    case 'splash-skip':
      if (ui.splash === 'visible') {
        ui.splash = 'leaving';
        render();
        setTimeout(() => { ui.splash = 'hidden'; render(); }, reducedMotion() ? 120 : 400);
      }
      break;
    case 'welcome-close':
      // Il clic sulla carta non chiude: chiude il pulsante o lo sfondo.
      const tgt = e.target as HTMLElement;
      if (tgt.closest && tgt.closest('[data-welcome-popup]')
        && !tgt.closest('button')) break;
      closeWelcome();
      break;
    case 'salary-dismiss': {
      ui.salaryDismissed = calc(state).period.key;
      render();
      break;
    }
    case 'history-toggle':
      ui.showAllHistory = !ui.showAllHistory;
      render();
      break;
    case 'theme-pref': setThemePreference(btn.dataset.theme); break;
    case 'number-format':
      if (['auto', 'it', 'en'].includes(btn.dataset.format)) {
        state.numberFormat = btn.dataset.format;
        save(); render();
      }
      break;
    case 'payday-reminder': {
      const next = state.paydayReminder === false;
      state.paydayReminder = next;
      save(); render();
      if (next && typeof Notification !== 'undefined'
        && Notification.permission === 'default') {
        Notification.requestPermission().then(() => render(), () => render());
      }
      break;
    }
    case 'support-copy': {
      if (!validateSupportReport()) { render(); break; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(buildSupportReport()).then(() => {
          ui.supportMsg = ss().reportCopied; ui.supportError = ''; render();
        }, () => {
          ui.supportError = ss().reportHelp; render();
        });
      } else {
        ui.supportError = ss().reportHelp;
        render();
      }
      break;
    }
    case 'view':
      ui.view = btn.dataset.view as string;
      ui.settingsConfirm = null;
      render();
      break;
    case 'bonifico':
      ui.lessOpen = false; ui.lessError = '';
      doBonifico(null);
      break;
    case 'undo-bonifico': undoBonifico(); break;
    case 'cycle-same': {
      const bonus = parseAmount(ui.cycleBonus);
      if (bonus > 1000000) {
        ui.cycleError = 'Il bonus sembra troppo grande: controlla il numero.';
        render(); break;
      }
      confirmCycleSalary(state.salary, bonus, ui.cycleBonusGoal);
      break;
    }
    case 'skip-cycle':
      ui.lessOpen = false;
      skipCycle();
      break;
    case 'less-toggle':
      ui.lessOpen = !ui.lessOpen; ui.lessError = '';
      render();
      break;
    case 'imprevisto-toggle':
      ui.imprevistoOpen = !ui.imprevistoOpen; ui.imprevistoError = '';
      render();
      break;
    case 'undo-adjust':
      state.cycleAdjust = null;
      save(); render();
      break;
    case 'pct-step':
      const pctKey = btn.dataset.key as keyof Pct;
      state.pct = adjustPct(state.pct, pctKey,
        state.pct[pctKey] + Number(btn.dataset.delta));
      save(); render();
      break;
    case 'fixed-chip':
      ui.addFixed.name = btn.dataset.name;
      ui.addFixedError = '';
      ui.focusFid = 'add-fixed-amount';
      render();
      break;
    case 'mand-remove': {
      const idx = state.mandatory.findIndex((m) => m.id === btn.dataset.id);
      state.mandatory = state.mandatory.filter((m) => m.id !== btn.dataset.id);
      const next = state.mandatory[Math.min(Math.max(idx, 0), state.mandatory.length - 1)];
      ui.focusFid = next ? 'mand-remove-' + next.id : 'add-fixed-name';
      save(); render();
      break;
    }
    case 'goal-toggle':
      ui.openGoalId = ui.openGoalId === btn.dataset.id ? null : (btn.dataset.id as string);
      ui.confirmRemoveGoalId = null;
      render();
      break;
    case 'goal-primary':
      state.primaryGoalId = btn.dataset.id as string;
      syncGoalMirror(state);
      save(); render();
      break;
    case 'goal-remove':
      ui.confirmRemoveGoalId = btn.dataset.id as string;
      render();
      break;
    case 'goal-remove-cancel':
      ui.confirmRemoveGoalId = null;
      render();
      break;
    case 'goal-remove-confirm': {
      const wasPrimary = state.primaryGoalId === btn.dataset.id;
      state.goals = state.goals.filter((g) => g.id !== btn.dataset.id);
      if (wasPrimary) {
        state.primaryGoalId = state.goals.length ? sortedGoals(state)[0].id : null;
      }
      if (ui.openGoalId === btn.dataset.id) ui.openGoalId = null;
      ui.confirmRemoveGoalId = null;
      syncGoalMirror(state);
      save(); render();
      break;
    }
    case 'goal-use-emergency': {
      const g = state.goals.find((x) => x.id === btn.dataset.id);
      if (g) {
        g.target = Math.round(calc(state).beniPrimari * 3);
        syncGoalMirror(state);
        save();
      }
      render();
      break;
    }
    case 'new-goal-preset':
      ui.newGoal.name = btn.dataset.name;
      if (btn.dataset.name === 'Fondo emergenza' && !parseAmount(ui.newGoal.target)) {
        const fixed = calc(state).beniPrimari;
        if (fixed > 0) ui.newGoal.target = String(Math.round(fixed * 3));
      }
      ui.newGoalError = '';
      render();
      break;
    case 'profile':
      if (!['single', 'coppia', 'famiglia'].includes(btn.dataset.profile as string)) break;
      state.profile = btn.dataset.profile as Profile;
      save(); render();
      break;
    case 'lang':
      if (!['it', 'de', 'en'].includes(btn.dataset.lang as string)) break;
      state.lang = btn.dataset.lang as Lang;
      save(); render();
      break;
    case 'export': {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'easybudget-backup-' + todayISO() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      break;
    }
    case 'redo': ui.settingsConfirm = 'redo'; render(); break;
    case 'wipe': ui.settingsConfirm = 'wipe'; render(); break;
    case 'settings-cancel': ui.settingsConfirm = null; render(); break;
    case 'redo-confirm':
      ui.settingsConfirm = null;
      state.flowVersion = 0;
      initOb();
      save(); render();
      break;
    case 'wipe-confirm': {
      const lang: Lang = state.lang;
      state = migrate(cloneDefault());
      state.lang = lang;
      ui.view = 'dashboard';
      ui.ob = null as unknown as ObDraft;
      ui.lessOpen = false; ui.lessAmount = ''; ui.lessError = '';
      ui.cycleAmount = null; ui.cycleBonus = ''; ui.cycleError = '';
      ui.settingsMsg = ''; ui.settingsError = '';
      ui.imprevistoOpen = false; ui.imprevistoAmount = ''; ui.imprevistoError = '';
      ui.openGoalId = null; ui.confirmRemoveGoalId = null;
      ui.newGoal = { name: '', target: '', date: '' }; ui.newGoalError = '';
      ui.addFixed = { name: '', amount: '' }; ui.addFixedError = '';
      ui.settingsConfirm = null;
      ui.donutSel = null;
      ui.salaryDismissed = null; ui.welcome = 'hidden'; ui.showAllHistory = false;
      ui.supportText = ''; ui.supportMsg = ''; ui.supportError = '';
      setThemePreference('system');
      try { localStorage.removeItem('easybudget-payday-notified'); } catch (e) { /* assente */ }
      saveNow();
      render();
      break;
    }
    /* onboarding */
    case 'ob-profile':
      if (ui.ob) ui.ob.profile = btn.dataset.profile as Profile;
      ui.ob.error = '';
      render();
      break;
    case 'ob-back':
      ui.ob.step = Math.max(0, ui.ob.step - 1);
      ui.ob.error = '';
      if (ui.ob.step === 1 || ui.ob.step === 2) ui.autofocus = true;
      render();
      break;
    case 'ob-skip-goal':
      ui.ob.goalName = ''; ui.ob.goalTarget = ''; ui.ob.goalDate = '';
      ui.ob.error = '';
      ui.ob.step = 5;
      render();
      break;
    case 'ob-exp-add': obAddExpense(); break;
    case 'ob-exp-remove':
      ui.ob.expenses.splice(Number(btn.dataset.index), 1);
      render();
      break;
    case 'ob-goal-preset':
      ui.ob.goalName = btn.dataset.name;
      ui.ob.error = '';
      render();
      break;
    case 'ob-use-emergency':
      ui.ob.goalTarget = String(Math.round(obDerived().obFixed * 3));
      render();
      break;
    case 'ob-share-step':
      ui.ob.shareTouched = true;
      ui.ob.saveShare = clamp(ui.ob.saveShare + Number(btn.dataset.delta), 0, 100);
      render();
      break;
    default: break;
  }
});

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */
document.addEventListener('submit', (e: Event) => {
  const form = (e.target as HTMLElement).closest('[data-form]') as HTMLFormElement | null;
  if (!form) return;
  e.preventDefault();
  const kind = form.dataset.form;
  ui.rawFocus = null;

  if (kind === 'ob-next') { obNext(); return; }

  if (kind === 'cycle-salary') {
    const amount = (ui.cycleAmount === null || !String(ui.cycleAmount).trim())
      ? state.salary : parseAmount(ui.cycleAmount);
    const bonus = parseAmount(ui.cycleBonus);
    if (!(amount > 0) || amount > 1000000) {
      ui.cycleError = state.lang === 'en' ? 'Write how much arrived, e.g. 2,000.' : 'Scrivi quanto è arrivato, es. 2.000.';
      render(); return;
    }
    if (bonus > 1000000) {
      ui.cycleError = 'Il bonus sembra troppo grande: controlla il numero.';
      render(); return;
    }
    confirmCycleSalary(amount, bonus, ui.cycleBonusGoal);
    return;
  }

  if (kind === 'support-report') {
    if (!validateSupportReport()) { render(); return; }
    const blob = new Blob([buildSupportReport()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'easybudget-segnalazione.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    ui.supportMsg = ss().reportReady;
    ui.supportError = '';
    render();
    return;
  }

  if (kind === 'less') {
    const amount = parseAmount(ui.lessAmount);
    if (!(amount > 0)) {
      ui.lessError = 'Scrivi quanto metti da parte questo mese, anche poco va bene.';
      render(); return;
    }
    const c = calc(state);
    if (amount > c.savedEff) {
      ui.lessError = 'Questo mese il piano è ' + eur(c.savedEff)
        + ': scrivi un importo fino a quello, oppure usa Bonifico fatto.';
      render(); return;
    }
    ui.lessOpen = false; ui.lessAmount = ''; ui.lessError = '';
    doBonifico(amount);
    return;
  }

  if (kind === 'imprevisto') {
    const c = calc(state);
    const entry = currentEntry(state, c.period);
    if (entry && (entry.bonifico || entry.skipped)) {
      ui.imprevistoError = 'Bonifico già fatto per questo ciclo: annullalo prima, '
        + 'poi ricalcoliamo il piano.';
      render(); return;
    }
    const amount = parseAmount(ui.imprevistoAmount)
      + (state.cycleAdjust && state.cycleAdjust.period === c.period.key
        ? Number(state.cycleAdjust.amount) || 0 : 0);
    const cap = c.savedMonthly + c.amounts.fun;
    if (!(amount > 0)) {
      ui.imprevistoError = 'Scrivi quanto costa l\'imprevisto, in euro.';
      render(); return;
    }
    if (amount > cap) {
      ui.imprevistoError = 'È più di quanto questo mese può coprire (' + eur(cap)
        + ' tra risparmio e svaghi). Metti la parte che copri ora, '
        + 'il resto si spalma sui prossimi stipendi.';
      render(); return;
    }
    state.cycleAdjust = { period: c.period.key, amount: Math.round(amount) };
    ui.imprevistoOpen = false; ui.imprevistoAmount = ''; ui.imprevistoError = '';
    save(); render();
    return;
  }

  if (kind === 'add-fixed') {
    const name = ui.addFixed.name.trim();
    const amount = parseAmount(ui.addFixed.amount);
    if (!name) {
      ui.addFixedError = 'Dai un nome alla spesa, es. Affitto.';
      render(); return;
    }
    if (!(amount > 0)) {
      ui.addFixedError = 'Scrivi quanto costa ogni mese, es. 550.';
      render(); return;
    }
    if (state.mandatory.some((m) => m.label.toLowerCase() === name.toLowerCase())) {
      ui.addFixedError = '"' + name + '" c\'è già nelle tue spese.';
      render(); return;
    }
    const usedFixed: Record<string, boolean> = {};
    state.mandatory.forEach((m) => { usedFixed[m.id] = true; });
    state.mandatory.push({
      id: uniqueId('m-', usedFixed), label: name, amount: clamp(amount, 0, 1000000),
    });
    ui.addFixed = { name: '', amount: '' };
    ui.addFixedError = '';
    ui.focusFid = 'add-fixed-name';
    save(); render();
    return;
  }

  if (kind === 'new-goal') {
    const name = ui.newGoal.name.trim();
    const target = parseAmount(ui.newGoal.target);
    if (!name) {
      ui.newGoalError = 'Dai un nome all\'obiettivo, es. Vacanza.';
      render(); return;
    }
    if (!(target > 0)) {
      ui.newGoalError = 'Scrivi quanto ti serve, in euro.';
      render(); return;
    }
    if (ui.newGoal.date && (!validGoalMonth(ui.newGoal.date)
      || ui.newGoal.date < todayISO().slice(0, 7))) {
      ui.newGoalError = 'La data dell\'obiettivo non può essere nel passato.';
      render(); return;
    }
    if (state.goals.length >= 12) {
      ui.newGoalError = 'Hai già 12 obiettivi: completane o rimuovine uno prima.';
      render(); return;
    }
    const usedGoals: Record<string, boolean> = {};
    state.goals.forEach((x) => { usedGoals[x.id] = true; });
    const g = {
      id: uniqueId('g-', usedGoals),
      name,
      target: Math.min(target, 10000000),
      saved: 0,
      date: ui.newGoal.date || null,
      createdAt: Date.now(),
    };
    state.goals.push(g);
    if (!state.primaryGoalId) state.primaryGoalId = g.id;
    syncGoalMirror(state);
    ui.newGoal = { name: '', target: '', date: '' };
    ui.newGoalError = '';
    save(); render();
  }
});

/* ------------------------------------------------------------------ */
/* Campi                                                               */
/* ------------------------------------------------------------------ */
const AMOUNT_BINDS: string[] = [
  'ob-amount', 'ob-exp', 'ob-add-amount', 'ob-goal-target', 'ob-goal-saved',
  'less-amount', 'imprevisto-amount', 'cycle-amount', 'cycle-bonus',
  'salary', 'add-fixed-amount',
  'mand-amount', 'goal-target', 'goal-saved', 'new-goal-target',
];
const NO_RENDER_BINDS: string[] = [
  'ob-add-name', 'ob-add-amount', 'less-amount', 'imprevisto-amount',
  'cycle-amount', 'cycle-bonus', 'cycle-bonus-goal',
  'add-fixed-name', 'add-fixed-amount', 'support-text', 'support-category',
];

function handleBind(el: HTMLInputElement): void {
  const bind = el.dataset.bind;
  if (!bind) return;
  if (bind.startsWith('ob-') && !ui.ob) return;
  let value = el.value;
  if (AMOUNT_BINDS.includes(bind)) {
    value = onlyAmount(value);
    if (el.value !== value) el.value = value;
  }
  if (el.dataset.fid) ui.rawFocus = { fid: el.dataset.fid, value };
  const id = el.dataset.id;

  switch (bind) {
    /* onboarding */
    case 'ob-amount': ui.ob.amount = value; ui.ob.error = ''; break;
    case 'ob-date': ui.ob.salaryDate = value; ui.ob.error = ''; break;
    case 'ob-exp': {
      const row = ui.ob.expenses[Number(el.dataset.index)];
      if (row) row.amount = value;
      break;
    }
    case 'ob-add-name': ui.ob.addName = value; break;
    case 'ob-add-amount': ui.ob.addAmount = value; break;
    case 'ob-goal-name': ui.ob.goalName = value; ui.ob.error = ''; break;
    case 'ob-goal-target': ui.ob.goalTarget = value; ui.ob.error = ''; break;
    case 'ob-goal-date': ui.ob.goalDate = value ? value.slice(0, 7) : ''; break;
    case 'ob-goal-saved': ui.ob.goalSaved = value; break;
    /* dashboard */
    case 'cycle-amount': ui.cycleAmount = value; ui.cycleError = ''; break;
    case 'cycle-bonus': ui.cycleBonus = value; ui.cycleError = ''; break;
    case 'cycle-bonus-goal': ui.cycleBonusGoal = el.checked === true; break;
    case 'less-amount': ui.lessAmount = value; break;
    case 'imprevisto-amount': ui.imprevistoAmount = value; break;
    /* stipendio */
    case 'salary': {
      const cBefore = calc(state);
      if (needsSalaryCheck(state, cBefore)) state.cycles = archivedCycles(state, cBefore);
      state.salary = clamp(parseAmount(value), 0, 1000000);
      state.salaryConfirmedPeriod = cBefore.period.key;
      save();
      break;
    }
    case 'salary-date':
      if (validISODate(value) && value <= todayISO()) {
        state.salaryDate = value;
        state.payday = parseISODate(value).getDate();
        state.salaryConfirmedPeriod = periodOf(state).key;
        save();
      }
      break;
    case 'account':
      if (['fun', 'pac', 'emergency'].includes(el.dataset.key as string)) {
        state.accounts[el.dataset.key as keyof Pct] = value;
        save();
      }
      break;
    case 'add-fixed-name': ui.addFixed.name = value; break;
    case 'add-fixed-amount': ui.addFixed.amount = value; break;
    case 'mand-name': {
      const m = state.mandatory.find((x) => x.id === id);
      if (m) { m.label = value; save(); }
      break;
    }
    case 'mand-amount': {
      const m = state.mandatory.find((x) => x.id === id);
      if (m) { m.amount = clamp(parseAmount(value), 0, 1000000); save(); }
      break;
    }
    /* obiettivi */
    case 'goal-name': {
      const g = state.goals.find((x) => x.id === id);
      if (g) { g.name = value; syncGoalMirror(state); save(); }
      break;
    }
    case 'goal-target': {
      const g = state.goals.find((x) => x.id === id);
      if (g) { g.target = clamp(parseAmount(value), 0, 10000000); syncGoalMirror(state); save(); }
      break;
    }
    case 'goal-saved': {
      const g = state.goals.find((x) => x.id === id);
      if (g) { g.saved = clamp(parseAmount(value), 0, 10000000); syncGoalMirror(state); save(); }
      break;
    }
    case 'goal-date': {
      const g = state.goals.find((x) => x.id === id);
      if (g) {
        const month = value ? value.slice(0, 7) : null;
        if (!month || (validGoalMonth(month) && month >= todayISO().slice(0, 7))) {
          g.date = month;
          syncGoalMirror(state);
          save();
        }
      }
      break;
    }
    case 'support-category': ui.supportCategory = value; break;
    case 'support-text':
      ui.supportText = value; ui.supportError = ''; ui.supportMsg = '';
      break;
    case 'settings-salary-date':
      if (validISODate(value) && value <= todayISO()) {
        state.salaryDate = value;
        state.payday = parseISODate(value).getDate();
        save();
      }
      break;
    case 'new-goal-name': ui.newGoal.name = value; ui.newGoalError = ''; break;
    case 'new-goal-target': ui.newGoal.target = value; ui.newGoalError = ''; break;
    case 'new-goal-date': ui.newGoal.date = value ? value.slice(0, 7) : ''; break;
    default: break;
  }

  if (!NO_RENDER_BINDS.includes(bind)) render();
}

document.addEventListener('input', (e: Event) => {
  const el = e.target as HTMLInputElement;
  if (!el.dataset || !el.dataset.bind) return;
  if (el.type === 'date' || el.type === 'range') return;
  handleBind(el);
});
document.addEventListener('change', (e: Event) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset && el.dataset.importFile) {
    handleImportFile(el.files && el.files[0]);
    return;
  }
  if (!el.dataset || !el.dataset.bind) return;
  if (el.type !== 'date' && el.type !== 'checkbox' && el.tagName !== 'SELECT') return;
  handleBind(el);
});

document.addEventListener('keydown', (e) => {
  if (ui.splash === 'visible' && ['Escape', 'Enter', ' '].includes(e.key)) {
    e.preventDefault();
    ui.splash = 'leaving';
    render();
    setTimeout(() => { ui.splash = 'hidden'; render(); }, reducedMotion() ? 120 : 400);
    return;
  }
  if (e.key === 'Escape' && ui.welcome === 'open') { closeWelcome(); return; }
  if (e.key === 'Escape' && showSalaryPopup()) {
    ui.salaryDismissed = calc(state).period.key;
    render();
  }
});

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
if (state.flowVersion < 4) initOb();
render();
// Apertura: logo per circa 4,6 s, poi dissolvenza 400 ms (5 s in tutto),
// saltabile con tocco o tastiera; movimento ridotto: brevissima.
setTimeout(() => {
  if (ui.splash !== 'visible') return;
  ui.splash = 'leaving';
  render();
  setTimeout(() => { ui.splash = 'hidden'; render(); }, reducedMotion() ? 120 : 400);
}, reducedMotion() ? 120 : 4600);
// Promemoria giorno di paga: solo aprendo l'app quel giorno, una volta
// per ciclo e solo con notifiche concesse.
try {
  const cBoot = calc(state);
  const entryBoot = currentEntry(state, cBoot.period);
  if (state.flowVersion >= 4 && state.paydayReminder !== false
    && cBoot.period.daysLeft === cBoot.period.daysTotal
    && !(entryBoot && (entryBoot.bonifico || entryBoot.skipped))
    && typeof Notification !== 'undefined' && Notification.permission === 'granted'
    && localStorage.getItem('easybudget-payday-notified') !== cBoot.period.key) {
    new Notification('EasyBudget', {
      body: ss().paydayReminder + ': ' + t().bonificoFatto,
      tag: 'easybudget-payday-' + cBoot.period.key,
    });
    localStorage.setItem('easybudget-payday-notified', cBoot.period.key);
  }
} catch (e) { /* resta il promemoria in Dashboard */ }
