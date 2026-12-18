const defaultMenu = [
  { id: "esp", name: "Espresso", category: "Kopi", price: 18000, printLabel: true },
  { id: "cap", name: "Cappuccino", category: "Kopi", price: 28000, printLabel: true },
  { id: "lat", name: "Cafe Latte", category: "Kopi", price: 30000, printLabel: true },
  { id: "aren", name: "Kopi Susu Aren", category: "Kopi", price: 26000, printLabel: true },
  { id: "matcha", name: "Matcha Latte", category: "Non Kopi", price: 32000, printLabel: true },
  { id: "choco", name: "Iced Chocolate", category: "Non Kopi", price: 29000, printLabel: true },
  { id: "croissant", name: "Butter Croissant", category: "Snack", price: 24000, printLabel: false },
  { id: "toast", name: "Smoked Beef Toast", category: "Snack", price: 36000, printLabel: false },
  { id: "pb-classic", name: "Photobooth Classic", category: "Photobooth", price: 45000, boothPackage: "classic", printLabel: false },
  { id: "pb-premium", name: "Photobooth Premium", category: "Photobooth", price: 75000, boothPackage: "premium", printLabel: false },
];

const storageKeys = {
  menu: "kopishop-pos-menu",
  history: "kopishop-pos-history",
  booth: "kopishop-pos-booth-sessions",
  boothLegacy: "pb_sessions",
  auth: "kasir-migi-auth",
  employee: "kasir-migi-employee",
  employees: "kasir-migi-employees",
  employeeLeaves: "kasir-migi-employee-leaves",
  employeeRoles: "kasir-migi-employee-roles",
  deletedEmployees: "kasir-migi-deleted-employees",
  sessionShift: "kasir-migi-session-shift",
  activeShift: "kasir-migi-active-shift",
  inventory: "kopishop-pos-inventory",
  inventoryDirty: "kopishop-pos-inventory-dirty",
  purchases: "kopishop-pos-purchases",
  recipes: "kopishop-pos-recipes",
  orderDrafts: "kopishop-pos-order-drafts",
  cashflowExpenses: "kopishop-pos-cashflow-expenses",
  discountVouchers: "kasir-migi-discount-vouchers",
  pendingDeletes: "kopishop-pos-pending-deletes",
  deletedTransactions: "kopishop-pos-deleted-transactions",
  activeView: "kasir-migi-active-view",
  shiftActions: "kasir-migi-shift-actions",
  shiftAssignments: "kasir-migi-shift-assignments",
  dailyCashReports: "kasir-migi-daily-cash-reports",
  juneRecoverySynced: "kasir-migi-june-recovery-synced-v1",
  analyticsCache: "kasir-migi-analytics-period-cache-v1",
  analyticsMonthCache: "kasir-migi-analytics-month-v1:",
  wifiReceipt: "kasir-migi-wifi-receipt",
  settingsDirty: "kasir-migi-settings-dirty",
  deviceId: "kasir-migi-device-id",
  lastDeviceWarning: "kasir-migi-last-device-warning",
  logoutSignal: "kasir-migi-logout-signal",
  lastRemoteLogout: "kasir-migi-last-remote-logout",
  attendanceResets: "kasir-migi-attendance-resets",
  marketingHashtags: "kasir-migi-marketing-hashtags",
  menuUpdatedAt: "kopishop-pos-menu-updated-at",
  closingChecklist: "kasir-migi-closing-checklist",
  closingChecklistCompletions: "kasir-migi-closing-checklist-completions",
  onlineCustomerPhones: "kasir-migi-online-customer-phones",
};

const defaultClosingChecklist = [
  { id: "chk-bar-clean", label: "Pastikan bar sudah bersih", shift: "Shift 2", enabled: true },
  { id: "chk-showcase", label: "Pastikan susu & espresso sudah dimasukkan ke showcase kembali", shift: "Shift 2", enabled: true },
  { id: "chk-cash-drawer", label: "Pastikan drawer cashier sudah dikunci", shift: "Shift 2", enabled: true },
];

const sessionTtlMs = 10 * 60 * 60 * 1000;

const defaultIngredientCategories = [
  "Bean Kopi",
  "Sirup",
  "Bubuk / Powder",
  "Susu / Creamer",
  "Gula",
  "Packaging",
  "Lainnya",
];

const boothPackagePhotoCounts = {
  single: 1,
  couple: 1,
  classic: 2,
  premium: 4,
};

const boothSyncChannel = "BroadcastChannel" in window ? new BroadcastChannel("photobooth-sync") : null;

const state = {
  cart: [],
  category: "Semua",
  search: "",
  payment: "Tunai",
  orderType: "normal",
  serviceType: "dine_in",
  discountType: "none",
  discountValue: 0,
  discountNote: "",
  discountVoucherId: "",
  pendingDiscountVoucherId: "",
  orderChannel: "Kasir",
  orderStatus: "unpaid",
  selectedDraftIds: [],
  batchPayment: "Tunai",
  paidOrderCategory: "Semua",
  chartRange: "daily",
  activeDraftId: "",
  payingDraftMode: false,
  activeInvoicePreview: null,
  pendingBoothCode: "",
  boothPhotos: [],
  boothStream: null,
  activeCashier: { online: false, employee: "" },
  menuEditCategory: "Semua",
  menuEditSearch: "",
  stockCategory: "Semua",
  pendingEmployeeDelete: "",
  editingTransactionId: "",
  editingTransactionItems: [],
  menuSaving: false,
  wifiEditing: false,
  reportShareText: "",
  analyticsPeriodKey: (() => { try { return JSON.parse(localStorage.getItem("kasir-migi-analytics-period-cache-v1"))?.key || ""; } catch { return ""; } })(),
  analyticsPeriodTransactions: (() => { try { const c = JSON.parse(localStorage.getItem("kasir-migi-analytics-period-cache-v1")); return Array.isArray(c?.transactions) ? c.transactions : []; } catch { return []; } })(),
  analyticsPeriodLoading: false,
  analyticsPeriodRequestId: 0,
  analyticsLoadError: "",
  analyticsLoadErrorPeriodKey: "",
  cashflowSalesPeriodKey: "",
  cashflowSalesTransactions: [],
  cashflowSalesRequestId: 0,
  logoutAfterOrder: false,
  shiftTransitionHandled: "",
  pendingLogin: null,
  orderProcessing: false,
  pendingSyncCount: 0,
  printerDevice: null,
  printerCharacteristic: null,
  labelPrinterDevice: null,
  labelPrinterCharacteristic: null,
};

// Semua sumber cetak label (checkout, cetak ulang, dan test) wajib melewati
// antrean yang sama agar byte raster tidak pernah saling berselingan.
let labelPrintQueue = Promise.resolve();

const bleServiceUuids = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "0000af00-0000-1000-8000-00805f9b34fb",
];

const bleCharacteristicUuids = [
  "00002af1-0000-1000-8000-00805f9b34fb",
  "49535343-8841-43f4-a8d4-ecbe34729bb3",
  "0000ff02-0000-1000-8000-00805f9b34fb",
  "bef8d6c9-9c21-4c9e-b632-bd58c1009f9f",
  "0000ffe1-0000-1000-8000-00805f9b34fb",
  "0000af01-0000-1000-8000-00805f9b34fb",
  "0000af02-0000-1000-8000-00805f9b34fb",
];

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const offlineDbName = "kasir-migi-offline";
const offlineStoreName = "transactions";
let offlineDbPromise = null;

const els = {
  tabs: document.querySelectorAll(".nav-tab"),
  views: document.querySelectorAll(".view-panel"),
  loginScreen: document.querySelector("#loginScreen"),
  loginForm: document.querySelector("#loginForm"),
  loginUsername: document.querySelector("#loginUsername"),
  loginPassword: document.querySelector("#loginPassword"),
  toggleLoginPassword: document.querySelector("#toggleLoginPassword"),
  toggleLoginPasswordIcon: document.querySelector("#toggleLoginPasswordIcon"),
  loginShift: document.querySelector("#loginShift"),
  loginEmployee: document.querySelector("#loginEmployee"),
  loginDutyRoleWrap: document.querySelector("#loginDutyRoleWrap"),
  loginDutyRole: document.querySelector("#loginDutyRole"),
  loginSubmitBtn: document.querySelector("#loginSubmitBtn"),
  loginHint: document.querySelector("#loginHint"),
  orderModal: document.querySelector("#orderModal"),
  orderForm: document.querySelector("#orderForm"),
  modalOrderList: document.querySelector("#modalOrderList"),
  stockEditModal: document.querySelector("#stockEditModal"),
  stockEditForm: document.querySelector("#stockEditForm"),
  cancelStockEdit: document.querySelector("#cancelStockEdit"),
  stockEditCancelBtn: document.querySelector("#stockEditCancelBtn"),
  stockEditName: document.querySelector("#stockEditName"),
  stockEditUnit: document.querySelector("#stockEditUnit"),
  stockEditCurrent: document.querySelector("#stockEditCurrent"),
  stockEditSlider: document.querySelector("#stockEditSlider"),
  stockEditInput: document.querySelector("#stockEditInput"),
  stockEditSummary: document.querySelector("#stockEditSummary"),
  billOrderBtn: document.querySelector("#billOrderBtn"),
  orderCustomerName: document.querySelector("#orderCustomerName"),
  orderTableNumber: document.querySelector("#orderTableNumber"),
  orderShift: document.querySelector("#orderShift"),
  orderChannels: document.querySelector("#orderChannels"),
  onlineOrderFields: document.querySelector("#onlineOrderFields"),
  onlineCustomerPhone: document.querySelector("#onlineCustomerPhone"),
  onlineShippingAddress: document.querySelector("#onlineShippingAddress"),
  onlineShippingFee: document.querySelector("#onlineShippingFee"),
  invoicePreviewModal: document.querySelector("#invoicePreviewModal"),
  invoicePreviewTitle: document.querySelector("#invoicePreviewTitle"),
  invoicePreviewImage: document.querySelector("#invoicePreviewImage"),
  invoiceCaptionText: document.querySelector("#invoiceCaptionText"),
  copyInvoiceCaptionBtn: document.querySelector("#copyInvoiceCaptionBtn"),
  invoicePreviewStatus: document.querySelector("#invoicePreviewStatus"),
  closeInvoicePreview: document.querySelector("#closeInvoicePreview"),
  downloadInvoiceBtn: document.querySelector("#downloadInvoiceBtn"),
  shareInvoiceBtn: document.querySelector("#shareInvoiceBtn"),
  shareInvoiceLabel: document.querySelector("#shareInvoiceLabel"),
  cancelOrderModal: document.querySelector("#cancelOrderModal"),
  todayLabel: document.querySelector("#todayLabel"),
  clockLabel: document.querySelector("#clockLabel"),
  activeEmployeeCard: document.querySelector("#activeEmployeeCard"),
  activeEmployeeHeader: document.querySelector("#activeEmployeeHeader"),
  employeeName: document.querySelector("#employeeName"),
  employeeStatusBadge: document.querySelector("#employeeStatusBadge"),
  employeeActiveNote: document.querySelector("#employeeActiveNote"),
  employeeAddForm: document.querySelector("#employeeAddForm"),
  employeeNewName: document.querySelector("#employeeNewName"),
  employeeList: document.querySelector("#employeeList"),
  roleAddForm: document.querySelector("#roleAddForm"),
  roleNewName: document.querySelector("#roleNewName"),
  roleList: document.querySelector("#roleList"),
  employeeDeleteModal: document.querySelector("#employeeDeleteModal"),
  employeeDeleteForm: document.querySelector("#employeeDeleteForm"),
  employeeDeleteName: document.querySelector("#employeeDeleteName"),
  cancelEmployeeDelete: document.querySelector("#cancelEmployeeDelete"),
  employeeDeleteCancelBtn: document.querySelector("#employeeDeleteCancelBtn"),
  dailyCashModal: document.querySelector("#dailyCashModal"),
  dailyCashForm: document.querySelector("#dailyCashForm"),
  dailyCashAmount: document.querySelector("#dailyCashAmount"),
  dailyCashDateLabel: document.querySelector("#dailyCashDateLabel"),
  inputDailyCashBtn: document.querySelector("#inputDailyCashBtn"),
  cancelDailyCash: document.querySelector("#cancelDailyCash"),
  dailyCashCancelBtn: document.querySelector("#dailyCashCancelBtn"),
  closingChecklistModal: document.querySelector("#closingChecklistModal"),
  closingChecklistModalForm: document.querySelector("#closingChecklistModalForm"),
  closingChecklistShiftBadge: document.querySelector("#closingChecklistShiftBadge"),
  closingChecklistTitle: document.querySelector("#closingChecklistTitle"),
  closingChecklistProgressText: document.querySelector("#closingChecklistProgressText"),
  closingChecklistProgressPercent: document.querySelector("#closingChecklistProgressPercent"),
  closingChecklistProgressFill: document.querySelector("#closingChecklistProgressFill"),
  closingChecklistItems: document.querySelector("#closingChecklistItems"),
  closeClosingChecklistBtn: document.querySelector("#closeClosingChecklistBtn"),
  cancelClosingChecklistBtn: document.querySelector("#cancelClosingChecklistBtn"),
  skipClosingChecklistBtn: document.querySelector("#skipClosingChecklistBtn"),
  confirmClosingChecklistBtn: document.querySelector("#confirmClosingChecklistBtn"),
  closingChecklistSettingsList: document.querySelector("#closingChecklistSettingsList"),
  closingChecklistSettingsForm: document.querySelector("#closingChecklistSettingsForm"),
  closingChecklistLabelInput: document.querySelector("#closingChecklistLabelInput"),
  closingChecklistShiftInput: document.querySelector("#closingChecklistShiftInput"),
  closingChecklistSubmitBtn: document.querySelector("#closingChecklistSubmitBtn"),
  closingChecklistCancelEditBtn: document.querySelector("#closingChecklistCancelEditBtn"),
  wifiSettingsForm: document.querySelector("#wifiSettingsForm"),
  wifiReceiptEnabled: document.querySelector("#wifiReceiptEnabled"),
  wifiName: document.querySelector("#wifiName"),
  wifiPassword: document.querySelector("#wifiPassword"),
  toggleWifiPassword: document.querySelector("#toggleWifiPassword"),
  toggleWifiPasswordIcon: document.querySelector("#toggleWifiPasswordIcon"),
  wifiDisplayInfo: document.querySelector("#wifiDisplayInfo"),
  wifiDisplaySsid: document.querySelector("#wifiDisplaySsid"),
  wifiDisplayPassword: document.querySelector("#wifiDisplayPassword"),
  btnEditWifi: document.querySelector("#btnEditWifi"),
  wifiFieldsContainer: document.querySelector("#wifiFieldsContainer"),
  checkoutWifiLine: document.querySelector("#checkoutWifiLine"),
  checkoutWifiReceipt: document.querySelector("#checkoutWifiReceipt"),
  transactionEditModal: document.querySelector("#transactionEditModal"),
  transactionEditForm: document.querySelector("#transactionEditForm"),
  transactionEditCloseBtn: document.querySelector("#transactionEditCloseBtn"),
  transactionEditCancelBtn: document.querySelector("#transactionEditCancelBtn"),
  transactionEditCode: document.querySelector("#transactionEditCode"),
  transactionEditOldTotal: document.querySelector("#transactionEditOldTotal"),
  transactionEditNewTotal: document.querySelector("#transactionEditNewTotal"),
  transactionEditItems: document.querySelector("#transactionEditItems"),
  transactionEditAddMenu: document.querySelector("#transactionEditAddMenu"),
  transactionEditAddBtn: document.querySelector("#transactionEditAddBtn"),
  transactionEditPayment: document.querySelector("#transactionEditPayment"),
  transactionEditReason: document.querySelector("#transactionEditReason"),
  logoutBtn: document.querySelector("#logoutBtn"),
  fullscreenToggle: document.querySelector("#fullscreenToggle"),
  printerToggle: document.querySelector("#printerToggle"),
  printerDropdown: document.querySelector("#printerDropdown"),
  printerStatus: document.querySelector("#printerStatus"),
  printerPaperSize: document.querySelector("#printerPaperSize"),
  printerCashDrawerMode: document.querySelector("#printerCashDrawerMode"),
  connectPrinter: document.querySelector("#connectPrinter"),
  receiptPrinterWarningBtn: document.querySelector("#receiptPrinterWarningBtn"),
  labelPrinterWarningBtn: document.querySelector("#labelPrinterWarningBtn"),
  testLogoPrint: document.querySelector("#testLogoPrint"),
  openCashDrawerBtn: document.querySelector("#openCashDrawerBtn"),
  printerHint: document.querySelector("#printerHint"),
  printerBadge: document.querySelector("#printerBadge"),
  printerTabKasir: document.querySelector("#printerTabKasir"),
  printerTabLabel: document.querySelector("#printerTabLabel"),
  printerPanelKasir: document.querySelector("#printerPanelKasir"),
  printerPanelLabel: document.querySelector("#printerPanelLabel"),
  labelPrinterStatus: document.querySelector("#labelPrinterStatus"),
  labelPrinterCheckoutWarning: null, // dipindahkan ke header icon #labelPrinterWarningBtn
  labelPrinterPrintEngine: document.querySelector("#labelPrinterPrintEngine"),
  labelPrinterPaperSize: document.querySelector("#labelPrinterPaperSize"),
  labelPrinterFeedMethod: document.querySelector("#labelPrinterFeedMethod"),
  labelPrinterManualSettings: document.querySelector("#labelPrinterManualSettings"),
  labelPrinterPitch: document.querySelector("#labelPrinterPitch"),
  labelPrinterLineSpacing: document.querySelector("#labelPrinterLineSpacing"),
  labelPrinterDelay: document.querySelector("#labelPrinterDelay"),
  labelPrinterMargin: document.querySelector("#labelPrinterMargin"),
  labelPrinterSpaces: document.querySelector("#labelPrinterSpaces"),
  labelPreviewPaper: document.querySelector("#labelPreviewPaper"),
  labelPreviewSticker: document.querySelector("#labelPreviewSticker"),
  labelPreviewLogo: document.querySelector("#labelPreviewLogo"),
  labelPreviewCustomImage: document.querySelector("#labelPreviewCustomImage"),
  labelStickerOffsetX: document.querySelector("#labelStickerOffsetX"),
  labelStickerOffsetXVal: document.querySelector("#labelStickerOffsetXVal"),

  openLabelSettingsBtn: document.querySelector("#openLabelSettingsBtn"),
  closeLabelSettingsBtn: document.querySelector("#closeLabelSettingsBtn"),
  saveLabelSettingsBtn: document.querySelector("#saveLabelSettingsBtn"),
  labelSettingsModal: document.querySelector("#labelSettingsModal"),

  labelPreviewDrinkName: document.querySelector("#labelPreviewDrinkName"),
  labelDrinkNameEnabled: document.querySelector("#labelDrinkNameEnabled"),
  labelDrinkNameBold: document.querySelector("#labelDrinkNameBold"),
  labelDrinkNameFontSize: document.querySelector("#labelDrinkNameFontSize"),
  labelDrinkNameFontSizeVal: document.querySelector("#labelDrinkNameFontSizeVal"),
  labelDrinkNameHeight: document.querySelector("#labelDrinkNameHeight"),
  labelDrinkNameHeightVal: document.querySelector("#labelDrinkNameHeightVal"),
  labelDrinkNameWidth: document.querySelector("#labelDrinkNameWidth"),

  labelPreviewNotes: document.querySelector("#labelPreviewNotes"),
  labelNotesEnabled: document.querySelector("#labelNotesEnabled"),
  labelNotesBold: document.querySelector("#labelNotesBold"),
  labelNotesFontSize: document.querySelector("#labelNotesFontSize"),
  labelNotesFontSizeVal: document.querySelector("#labelNotesFontSizeVal"),
  labelNotesWidth: document.querySelector("#labelNotesWidth"),

  labelPreviewOrderCode: document.querySelector("#labelPreviewOrderCode"),
  labelOrderCodeEnabled: document.querySelector("#labelOrderCodeEnabled"),
  labelOrderCodeBold: document.querySelector("#labelOrderCodeBold"),
  labelOrderCodeFontSize: document.querySelector("#labelOrderCodeFontSize"),
  labelOrderCodeFontSizeVal: document.querySelector("#labelOrderCodeFontSizeVal"),
  labelOrderCodeWidth: document.querySelector("#labelOrderCodeWidth"),

  labelPreviewCustomer: document.querySelector("#labelPreviewCustomer"),
  labelPreviewServiceType: document.querySelector("#labelPreviewServiceType"),
  labelCustomerEnabled: document.querySelector("#labelCustomerEnabled"),
  labelCustomerBold: document.querySelector("#labelCustomerBold"),
  labelCustomerFontSize: document.querySelector("#labelCustomerFontSize"),
  labelCustomerFontSizeVal: document.querySelector("#labelCustomerFontSizeVal"),
  labelCustomerWidth: document.querySelector("#labelCustomerWidth"),

  labelPreviewCounter: document.querySelector("#labelPreviewCounter"),
  labelCounterEnabled: document.querySelector("#labelCounterEnabled"),
  labelCounterBold: document.querySelector("#labelCounterBold"),
  labelCounterFontSize: document.querySelector("#labelCounterFontSize"),
  labelCounterFontSizeVal: document.querySelector("#labelCounterFontSizeVal"),
  labelCounterWidth: document.querySelector("#labelCounterWidth"),

  labelPreviewCustomText: document.querySelector("#labelPreviewCustomText"),
  labelCustomTextEnabled: document.querySelector("#labelCustomTextEnabled"),
  labelCustomTextValue: document.querySelector("#labelCustomTextValue"),
  labelCustomTextBold: document.querySelector("#labelCustomTextBold"),
  labelCustomTextFontSize: document.querySelector("#labelCustomTextFontSize"),
  labelCustomTextFontSizeVal: document.querySelector("#labelCustomTextFontSizeVal"),
  labelCustomTextWidth: document.querySelector("#labelCustomTextWidth"),

  labelPreviewBarcode: document.querySelector("#labelPreviewBarcode"),
  labelLogoEnabled: document.querySelector("#labelLogoEnabled"),
  labelLogoWidth: document.querySelector("#labelLogoWidth"),
  labelServiceTypeEnabled: document.querySelector("#labelServiceTypeEnabled"),
  labelServiceTypeFontSize: document.querySelector("#labelServiceTypeFontSize"),
  labelServiceTypeFontSizeVal: document.querySelector("#labelServiceTypeFontSizeVal"),
  labelBarcodeEnabled: document.querySelector("#labelBarcodeEnabled"),
  labelBarcodeWidth: document.querySelector("#labelBarcodeWidth"),
  labelCustomImageEnabled: document.querySelector("#labelCustomImageEnabled"),
  labelCustomImageFile: document.querySelector("#labelCustomImageFile"),
  labelCustomImageHint: document.querySelector("#labelCustomImageHint"),
  removeLabelCustomImage: document.querySelector("#removeLabelCustomImage"),
  connectLabelPrinter: document.querySelector("#connectLabelPrinter"),
  testLabelPrint: document.querySelector("#testLabelPrint"),
  labelPrinterHint: document.querySelector("#labelPrinterHint"),
  itemCustomModal: document.querySelector("#itemCustomModal"),
  itemCustomForm: document.querySelector("#itemCustomForm"),
  customItemName: document.querySelector("#customItemName"),
  closeItemCustom: document.querySelector("#closeItemCustom"),
  itemCustomSaveBtn: document.querySelector("#itemCustomSaveBtn"),
  itemCustomNoteOptions: document.querySelector("#itemCustomNoteOptions"),

  customApplyGroup: document.querySelector("#customApplyGroup"),
  customApplyTarget: document.querySelector("#customApplyTarget"),
  customApplyAllBtn: document.querySelector("#customApplyAllBtn"),
  customTemp: document.querySelector("#customTemp"),
  customIce: document.querySelector("#customIce"),
  customIceGroup: document.querySelector("#customIceGroup"),
  customSugar: document.querySelector("#customSugar"),
  customSize: document.querySelector("#customSize"),
  customTextNote: document.querySelector("#customTextNote"),
  categoryTabs: document.querySelector("#categoryTabs"),
  menuGrid: document.querySelector("#menuGrid"),
  menuSearch: document.querySelector("#menuSearch"),
  resetFilter: document.querySelector("#resetFilter"),
  openCustomOrder: document.querySelector("#openCustomOrder"),
  customOrderModal: document.querySelector("#customOrderModal"),
  customOrderForm: document.querySelector("#customOrderForm"),
  cancelCustomOrder: document.querySelector("#cancelCustomOrder"),
  customOrderCancelBtn: document.querySelector("#customOrderCancelBtn"),
  customOrderPrice: document.querySelector("#customOrderPrice"),
  customOrderIngredient: document.querySelector("#customOrderIngredient"),
  customOrderIngredientQty: document.querySelector("#customOrderIngredientQty"),
  customOrderIngredientUnit: document.querySelector("#customOrderIngredientUnit"),
  customOrderAddSecondBean: document.querySelector("#customOrderAddSecondBean"),
  customOrderSecondBeanWrap: document.querySelector("#customOrderSecondBeanWrap"),
  customOrderRemoveSecondBean: document.querySelector("#customOrderRemoveSecondBean"),
  customOrderIngredient2: document.querySelector("#customOrderIngredient2"),
  customOrderIngredientQty2: document.querySelector("#customOrderIngredientQty2"),
  customOrderIngredientUnit2: document.querySelector("#customOrderIngredientUnit2"),
  customOrderInfo: document.querySelector("#customOrderInfo"),
  checkoutPanel: document.querySelector(".checkout-panel"),
  cartList: document.querySelector("#cartList"),
  cartTitle: document.querySelector("#cartTitle"),
  subtotal: document.querySelector("#subtotal"),
  discountLine: document.querySelector("#discountLine"),
  discountTotal: document.querySelector("#discountTotal"),
  grandTotal: document.querySelector("#grandTotal"),
  shippingLine: document.querySelector("#shippingLine"),
  shippingFeeTotal: document.querySelector("#shippingFeeTotal"),
  invoiceGrandLine: document.querySelector("#invoiceGrandLine"),
  invoiceGrandTotal: document.querySelector("#invoiceGrandTotal"),
  cartSubtotal: document.querySelector("#cartSubtotal"),
  cartGrandTotal: document.querySelector("#cartGrandTotal"),
  orderTypeTabs: document.querySelector("#orderTypeTabs"),
  dineTakeBox: document.querySelector("#dineTakeBox"),
  dineTakeTabs: document.querySelector("#dineTakeTabs"),
  staffDrinkInfo: document.querySelector("#staffDrinkInfo"),
  discountBox: document.querySelector("#discountBox"),
  discountVoucherSelect: document.querySelector("#discountVoucherSelect"),
  applyDiscountVoucher: document.querySelector("#applyDiscountVoucher"),
  clearDiscountVoucher: document.querySelector("#clearDiscountVoucher"),
  voucherDiscountInfo: document.querySelector("#voucherDiscountInfo"),
  monthDiscountTotal: document.querySelector("#monthDiscountTotal"),
  monthDiscountCount: document.querySelector("#monthDiscountCount"),
  discountAnalyticsList: document.querySelector("#discountAnalyticsList"),
  discountVoucherForm: document.querySelector("#discountVoucherForm"),
  voucherCode: document.querySelector("#voucherCode"),
  voucherType: document.querySelector("#voucherType"),
  voucherValue: document.querySelector("#voucherValue"),
  voucherNote: document.querySelector("#voucherNote"),
  discountVoucherList: document.querySelector("#discountVoucherList"),
  paidAmountLabel: document.querySelector("#paidAmountLabel"),
  paidAmountWrap: document.querySelector("#paidAmountWrap"),
  paidAmount: document.querySelector("#paidAmount"),
  quickCashRow: document.querySelector("#quickCashRow"),
  changeLine: document.querySelector("#changeLine"),
  changeDue: document.querySelector("#changeDue"),
  clearCart: document.querySelector("#clearCart"),
  clearCartPanel: document.querySelector("#clearCartPanel"),
  paymentMethods: document.querySelector("#paymentMethods"),
  checkoutBtn: document.querySelector("#checkoutBtn"),
  receiptPaper: document.querySelector("#receiptPaper"),
  customerName: document.querySelector("#customerName"),
  tableNumber: document.querySelector("#tableNumber"),
  boothPackage: document.querySelector("#boothPackage"),
  latestBoothCode: document.querySelector("#latestBoothCode"),
  shiftChip: document.querySelector("#shiftChip"),
  shiftChipCount: document.querySelector("#shiftChipCount"),
  shiftTotal: document.querySelector("#shiftTotal"),
  shiftCount: document.querySelector("#shiftCount"),
  activeShiftLabel: document.querySelector("#activeShiftLabel"),
  closeShiftBtn: document.querySelector("#closeShiftBtn"),
  historyList: document.querySelector("#historyList"),
  dailySummary: document.querySelector("#dailySummary"),
  dailyReportText: document.querySelector("#dailyReportText"),
  copyDailyReport: document.querySelector("#copyDailyReport"),
  shareDailyReport: document.querySelector("#shareDailyReport"),
  downloadDailyPdf: document.querySelector("#downloadDailyPdf"),
  dailyReportShareStatus: document.querySelector("#dailyReportShareStatus"),
  orderStatusTabs: document.querySelector("#orderStatusTabs"),
  orderList: document.querySelector("#orderList"),
  batchPayBar: document.querySelector("#batchPayBar"),
  batchSelectAllBtn: document.querySelector("#batchSelectAllBtn"),
  batchPaySummary: document.querySelector("#batchPaySummary"),
  batchClearSelectionBtn: document.querySelector("#batchClearSelectionBtn"),
  openBatchPayModalBtn: document.querySelector("#openBatchPayModalBtn"),
  batchPayModal: document.querySelector("#batchPayModal"),
  batchPayForm: document.querySelector("#batchPayForm"),
  cancelBatchPayModal: document.querySelector("#cancelBatchPayModal"),
  closeBatchPayBtn: document.querySelector("#closeBatchPayBtn"),
  submitBatchPayBtn: document.querySelector("#submitBatchPayBtn"),
  batchModalOrdersHeading: document.querySelector("#batchModalOrdersHeading"),
  batchModalOrderList: document.querySelector("#batchModalOrderList"),
  batchSubtotal: document.querySelector("#batchSubtotal"),
  batchDiscountLine: document.querySelector("#batchDiscountLine"),
  batchDiscountTotal: document.querySelector("#batchDiscountTotal"),
  batchGrandTotal: document.querySelector("#batchGrandTotal"),
  batchPaymentMethods: document.querySelector("#batchPaymentMethods"),
  batchPaidAmountLabel: document.querySelector("#batchPaidAmountLabel"),
  batchPaidAmount: document.querySelector("#batchPaidAmount"),
  batchPaidAmountPreview: document.querySelector("#batchPaidAmountPreview"),
  batchQuickCashRow: document.querySelector("#batchQuickCashRow"),
  batchChangeDue: document.querySelector("#batchChangeDue"),
  batchWifiLine: document.querySelector("#batchWifiLine"),
  batchWifiReceipt: document.querySelector("#batchWifiReceipt"),
  unpaidOrderCount: document.querySelector("#unpaidOrderCount"),
  kitchenOrderCount: document.querySelector("#kitchenOrderCount"),
  paidOrderCount: document.querySelector("#paidOrderCount"),
  paidOrderDate: document.querySelector("#paidOrderDate"),
  paidOrderCategoryTabs: document.querySelector("#paidOrderCategoryTabs"),
  connectionStatus: document.querySelector("#connectionStatus"),
  pendingSyncCount: document.querySelector("#pendingSyncCount"),
  manualSyncBtn: document.querySelector("#manualSyncBtn"),
  manualSyncOrdersBtn: document.querySelector("#manualSyncOrdersBtn"),
  recoverAllOfflineBtn: document.querySelector("#recoverAllOfflineBtn"),
  loginEmergencyRecoverBtn: document.querySelector("#loginEmergencyRecoverBtn"),
  pendingSyncList: document.querySelector("#pendingSyncList"),
  analyticsMonth: document.querySelector("#analyticsMonth"),
  analyticsDate: document.querySelector("#analyticsDate"),
  analyticsYear: document.querySelector("#analyticsYear"),
  chartRangeTabs: document.querySelector("#chartRangeTabs"),
  analyticsRevenueLabel: document.querySelector("#analyticsRevenueLabel"),
  analyticsTunaiLabel: document.querySelector("#analyticsTunaiLabel"),
  analyticsQrisLabel: document.querySelector("#analyticsQrisLabel"),
  analyticsAverageLabel: document.querySelector("#analyticsAverageLabel"),
  analyticsDiscountLabel: document.querySelector("#analyticsDiscountLabel"),
  monthRevenue: document.querySelector("#monthRevenue"),
  monthTunaiRevenue: document.querySelector("#monthTunaiRevenue"),
  monthQrisRevenue: document.querySelector("#monthQrisRevenue"),
  avgDailyRevenue: document.querySelector("#avgDailyRevenue"),
  monthTransactions: document.querySelector("#monthTransactions"),
  monthItems: document.querySelector("#monthItems"),
  landingViewCount: document.querySelector("#landingViewCount"),
  analyticsLoadingBanner: document.querySelector("#analyticsLoadingBanner"),
  contributionPeriodLabel: document.querySelector("#contributionPeriodLabel"),
  contributionBar: document.querySelector("#contributionBar"),
  contributionGrid: document.querySelector("#contributionGrid"),
  revenueChart: document.querySelector("#revenueChart"),
  bestsellerList: document.querySelector("#bestsellerList"),
  insightList: document.querySelector("#insightList"),
  ingredientOutList: document.querySelector("#ingredientOutList"),
  menuForm: document.querySelector("#menuForm"),
  menuSubmitBtn: document.querySelector("#menuSubmitBtn"),
  menuId: document.querySelector("#menuId"),
  menuName: document.querySelector("#menuName"),
  menuCategorySelect: document.querySelector("#menuCategorySelect"),
  menuCategoryCustom: document.querySelector("#menuCategoryCustom"),
  menuCategory: document.querySelector("#menuCategory"),
  menuPrice: document.querySelector("#menuPrice"),
  menuImageFile: document.querySelector("#menuImageFile"),
  menuImage: document.querySelector("#menuImage"),
  menuImagePreview: document.querySelector("#menuImagePreview"),
  menuPrintLabel: document.querySelector("#menuPrintLabel"),
  menuActive: document.querySelector("#menuActive"),
  cancelMenuEdit: document.querySelector("#cancelMenuEdit"),
  menuTable: document.querySelector("#menuTable"),
  menuEditSearch: document.querySelector("#menuEditSearch"),
  purchaseForm: document.querySelector("#purchaseForm"),
  purchaseMenuId: document.querySelector("#purchaseMenuId"),
  ingredientCategorySelect: document.querySelector("#ingredientCategorySelect"),
  ingredientCategoryCustom: document.querySelector("#ingredientCategoryCustom"),
  ingredientCategory: document.querySelector("#ingredientCategory"),
  purchaseQty: document.querySelector("#purchaseQty"),
  ingredientUnit: document.querySelector("#ingredientUnit"),
  purchaseCost: document.querySelector("#purchaseCost"),
  purchaseNote: document.querySelector("#purchaseNote"),
  stockCategoryTabs: document.querySelector("#stockCategoryTabs"),
  stockAvailabilityList: document.querySelector("#stockAvailabilityList"),
  stockAlert: document.querySelector("#stockAlert"),
  stockTable: document.querySelector("#stockTable"),
  priceListToggle: document.querySelector("#priceListToggle"),
  priceListContent: document.querySelector("#priceListContent"),
  syncTodayStockBtn: document.querySelector("#syncTodayStockBtn"),
  purchaseHistory: document.querySelector("#purchaseHistory"),
  recipeIngredientRows: document.querySelector("#recipeIngredientRows"),
  addRecipeIngredient: document.querySelector("#addRecipeIngredient"),
  menuEditCategoryTabs: document.querySelector("#menuEditCategoryTabs"),
  cashflowExpenseForm: document.querySelector("#cashflowExpenseForm"),
  cfExpenseNote: document.querySelector("#cfExpenseNote"),
  cfIngredientQtyWrap: document.querySelector("#cfIngredientQtyWrap"),
  cfExpenseQty: document.querySelector("#cfExpenseQty"),
  cfExpenseUnit: document.querySelector("#cfExpenseUnit"),
  cfExpenseAmount: document.querySelector("#cfExpenseAmount"),
  cfExpenseCategory: document.querySelector("#cfExpenseCategory"),
  cashflowList: document.querySelector("#cashflowList"),
  cashflowSearch: document.querySelector("#cashflowSearch"),
  cfTotalIn: document.querySelector("#cfTotalIn"),
  cfTotalOut: document.querySelector("#cfTotalOut"),
  cfNet: document.querySelector("#cfNet"),
  cfInCount: document.querySelector("#cfInCount"),
  cfOutCount: document.querySelector("#cfOutCount"),
  cfNetLabel: document.querySelector("#cfNetLabel"),
  cfFilterTabs: document.querySelector("#cfFilterTabs"),
  cashflowPeriodTabs: document.querySelector("#cashflowPeriodTabs"),
  cashflowMonth: document.querySelector("#cashflowMonth"),
  cashflowDate: document.querySelector("#cashflowDate"),
  boothVideo: document.querySelector("#boothVideo"),
  cameraPlaceholder: document.querySelector("#cameraPlaceholder"),
  startCamera: document.querySelector("#startCamera"),
  capturePhoto: document.querySelector("#capturePhoto"),
  boothStatus: document.querySelector("#boothStatus"),
  boothCustomer: document.querySelector("#boothCustomer"),
  boothSessionPackage: document.querySelector("#boothSessionPackage"),
  photoCount: document.querySelector("#photoCount"),
  boothCanvas: document.querySelector("#boothCanvas"),
  resetBooth: document.querySelector("#resetBooth"),
  downloadBooth: document.querySelector("#downloadBooth"),
  boothQueue: document.querySelector("#boothQueue"),
  toast: document.querySelector("#toast"),
  toastUrgent: document.querySelector("#toastUrgent"),
};

function money(value) {
  return rupiah.format(value || 0).replace(/\u00a0/g, " ");
}

function quantityLabel(value) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(Number(value || 0));
}

function parseRupiah(value) {
  if (typeof value === "number") return value;
  let str = String(value || "").trim();
  if (str.includes(",") || /[^\d.-]/.test(str)) {
    str = str.replace(/[^\d,.-]/g, "");
    if (str.includes(",")) {
      str = str.replace(/\./g, "").replace(",", ".");
    } else {
      str = str.replace(/\./g, "");
    }
  }
  return Number(str) || 0;
}

const jakartaOffsetHours = 7;

function dateKey(value = new Date()) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  const jakartaTime = new Date(date.getTime() + jakartaOffsetHours * 60 * 60 * 1000);
  const month = String(jakartaTime.getUTCMonth() + 1).padStart(2, "0");
  const day = String(jakartaTime.getUTCDate()).padStart(2, "0");
  return `${jakartaTime.getUTCFullYear()}-${month}-${day}`;
}

function monthKey(value = new Date()) {
  return dateKey(value).slice(0, 7);
}

function jakartaDateRange(startYear, startMonthIndex, startDay, endYear, endMonthIndex, endDay) {
  return {
    startDate: new Date(Date.UTC(startYear, startMonthIndex, startDay, -jakartaOffsetHours)).toISOString(),
    endDate: new Date(Date.UTC(endYear, endMonthIndex, endDay, -jakartaOffsetHours)).toISOString(),
  };
}

function dayDateRange(day = dateKey()) {
  const [year, monthNumber, dayNumber] = String(day || dateKey()).split("-").map(Number);
  return jakartaDateRange(year, monthNumber - 1, dayNumber, year, monthNumber - 1, dayNumber + 1);
}

function monthDateRange(month = monthKey()) {
  const [year, monthNumber] = String(month || monthKey()).split("-").map(Number);
  const start = { year, monthIndex: monthNumber - 1, day: 1 };
  const end = monthNumber === 12
    ? { year: year + 1, monthIndex: 0, day: 1 }
    : { year, monthIndex: monthNumber, day: 1 };
  return {
    ...jakartaDateRange(start.year, start.monthIndex, start.day, end.year, end.monthIndex, end.day),
  };
}

function selectedAnalyticsYear() {
  const year = Number(els.analyticsYear?.value || selectedMonth().slice(0, 4));
  return Number.isFinite(year) ? year : new Date().getFullYear();
}

function yearDateRange(year = selectedAnalyticsYear()) {
  return jakartaDateRange(year, 0, 1, year + 1, 0, 1);
}

function analyticsPeriodKey(range = state.chartRange) {
  return range === "daily" ? `month:${selectedMonth()}` : `year:${selectedAnalyticsYear()}`;
}

function analyticsDateRange(range = state.chartRange) {
  return range === "daily" ? monthDateRange(selectedMonth()) : yearDateRange(selectedAnalyticsYear());
}

function dayOrderPrefix(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  const jakartaTime = new Date(date.getTime() + jakartaOffsetHours * 60 * 60 * 1000);
  return ["M", "S", "SS", "R", "K", "J", "SB"][jakartaTime.getUTCDay()];
}

function isOnlineChannel(channel) {
  return ["GoFood", "GrabFood", "ShopeeFood"].includes(channel);
}

function paymentReportMethods() {
  return ["Tunai", "QRIS", "GoFood", "GrabFood", "ShopeeFood"];
}

function paymentUiMeta(method = "Tunai") {
  const meta = {
    Tunai: { icon: "ph-money", tone: "cash" },
    QRIS: { icon: "ph-qr-code", tone: "qris" },
    GoFood: { icon: "ph-bowl-food", tone: "gofood" },
    GrabFood: { icon: "ph-car", tone: "grabfood" },
    ShopeeFood: { icon: "ph-shopping-bag", tone: "shopeefood" },
  };
  return meta[method] || { icon: "ph-wallet", tone: "default" };
}

function transactionPaymentMethod(transaction = {}) {
  if (isOnlineChannel(transaction.channel)) return transaction.channel;
  return transaction.payment || "Tunai";
}

function transactionPaymentTotal(transaction = {}) {
  return Number(transaction.grandTotal || 0);
}

function transactionPaymentBreakdownLabel(transaction = {}) {
  if (!transaction.paymentBreakdown || typeof transaction.paymentBreakdown !== "object" || Array.isArray(transaction.paymentBreakdown)) {
    return transactionPaymentMethod(transaction);
  }
  const lines = paymentReportMethods()
    .map((method) => [method, Number(transaction.paymentBreakdown[method] || 0)])
    .filter(([, amount]) => amount > 0)
    .map(([method, amount]) => `${method} ${money(amount)}`);
  return lines.length ? lines.join(" · ") : transactionPaymentMethod(transaction);
}

function paymentTotalsFor(transactions = []) {
  return revenueTransactions(transactions).reduce((map, entry) => {
    if (entry.paymentBreakdown && typeof entry.paymentBreakdown === "object" && !Array.isArray(entry.paymentBreakdown)) {
      paymentReportMethods().forEach((method) => {
        const amount = Number(entry.paymentBreakdown[method] || 0);
        if (amount) map.set(method, (map.get(method) || 0) + amount);
      });
      return map;
    }
    const method = transactionPaymentMethod(entry);
    map.set(method, (map.get(method) || 0) + transactionPaymentTotal(entry));
    return map;
  }, new Map());
}

function onlineChannelSuffix(channel) {
  if (channel === "GoFood") return "-G";
  if (channel === "GrabFood") return "-GB";
  if (channel === "ShopeeFood") return "-S";
  if (channel === "Online") return "-W";
  return isOnlineChannel(channel) ? "-O" : "";
}

function autoShiftName(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return date.getHours() >= 17 ? "Shift 2" : "Shift 1";
}

function normalizeShift(value) {
  return value === "Shift 2" ? "Shift 2" : "Shift 1";
}

function getActiveShift(value = new Date()) {
  const auth = getAuth();
  const automaticShift = autoShiftName(value);
  const sessionShift = normalizeShift(auth?.shift || automaticShift);
  if (auth?.loggedIn && auth.role === "cashier" && state.logoutAfterOrder && sessionShift !== automaticShift) {
    return sessionShift;
  }
  return auth?.loggedIn && sessionShift !== automaticShift ? automaticShift : sessionShift;
}

function currentShiftName(value = new Date()) {
  return getActiveShift(value);
}

function shiftScheduleText(value = new Date()) {
  const shift = getActiveShift();
  return `${shift} · ${shift === "Shift 1" ? "10.00-17.00" : "17.00-23.00"}`;
}

function oppositeShift(shift) {
  return normalizeShift(shift) === "Shift 1" ? "Shift 2" : "Shift 1";
}

function transactionShift(transaction = {}) {
  if (transaction.recoveryImport || transaction.shift === "Recovery Harian") return "Recovery Harian";
  const createdAt = transaction.createdAt ? new Date(transaction.createdAt) : null;
  if (createdAt && !Number.isNaN(createdAt.getTime())) return autoShiftName(createdAt);
  return normalizeShift(transaction.shift);
}

function isShiftOperating(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  const hour = date.getHours();
  return hour >= 10 && hour < 23;
}

function isHelperDay(value = new Date()) {
  const day = (value instanceof Date ? value : new Date(value)).getDay();
  return day === 5 || day === 6 || day === 0;
}

function normalizeDutyRole(value, date = new Date()) {
  if (value === "helper") {
    return isHelperDay(date) ? "helper" : "karyawan";
  }
  return value || "karyawan";
}

function dutyRoleLabel(value = currentDutyRole()) {
  if (value === "helper") return "Helper";
  if (value === "karyawan") return "Crew";
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "Crew";
}

function orderSequenceFromId(id, prefix) {
  const match = String(id || "").match(new RegExp(`^${prefix}-(\\d+)(?:-O|-G|-GB|-S|-W)?$`));
  return match ? Number(match[1]) : 0;
}

function orderCodeForSequence(entry = {}) {
  return entry.orderCode || entry.displayCode || entry.id;
}

function nextDailyOrderCode(date = new Date(), channel = state.orderChannel) {
  const prefix = dayOrderPrefix(date);
  const today = dateKey(date);
  const existing = [...getHistory(), ...getOrderDrafts()].filter((entry) => dateKey(entry.createdAt) === today);
  const deleted = getDeletedTransactionTombstones().filter((entry) => dateKey(entry.createdAt) === today);
  const highest = [...existing, ...deleted].reduce((max, entry) => Math.max(max, orderSequenceFromId(orderCodeForSequence(entry), prefix)), 0);
  const number = String(highest + 1).padStart(3, "0");
  return `${prefix}-${number}${onlineChannelSuffix(channel)}`;
}

function sequentialPaidOrderCode(transaction, sequence) {
  const prefix = dayOrderPrefix(transaction?.createdAt || new Date());
  const number = String(sequence || 1).padStart(3, "0");
  return `${prefix}-${number}${onlineChannelSuffix(transaction?.channel)}`;
}

function paidOrderDisplayCodes(transactions = []) {
  return new Map(
    [...transactions]
      .filter(isPaidTransaction)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((transaction, index) => [transaction.id, sequentialPaidOrderCode(transaction, index + 1)]),
  );
}

function paidOrderDisplayCode(transaction, transactions = getHistory()) {
  if (!transaction) return "";
  const sameDay = transactions.filter((entry) => dateKey(entry.createdAt) === dateKey(transaction.createdAt));
  if (!sameDay.some((entry) => entry.id === transaction.id)) sameDay.push(transaction);
  return paidOrderDisplayCodes(sameDay).get(transaction.id) || transaction.id;
}

function receiptDisplayCode(transaction, kind = "paid") {
  return kind === "bill" ? transaction?.orderCode || transaction?.displayCode || transaction?.id || "" : paidOrderDisplayCode(transaction);
}

function transactionReportDate(transaction = {}) {
  const recoveryDate = String(transaction.id || "").match(/^RECOVERY-(\d{4}-\d{2}-\d{2})$/)?.[1];
  return recoveryDate || dateKey(transaction.createdAt);
}

function transactionReportMonth(transaction = {}) {
  return transactionReportDate(transaction).slice(0, 7);
}

function transactionReportYear(transaction = {}) {
  return transactionReportDate(transaction).slice(0, 4);
}

function receiptTableLabel(transaction, displayCode) {
  const value = String(transaction?.table || "").trim();
  if (!value || value === transaction?.id || /^[A-Z]+-\d{3}(?:-O|-G|-GB|-S|-W)?$/.test(value)) return displayCode;
  return value;
}

function transactionCategories(transaction) {
  return [...new Set((transaction?.items || []).map((item) => item.category || "Lainnya"))];
}

function orderMatchesPaidCategory(transaction, category = "Semua") {
  return category === "Semua" || transactionCategories(transaction).includes(category);
}

function paidOrderCategories(transactions = []) {
  const categories = ["Semua", ...getMenuCategories()];
  const existing = new Set(categories);
  const transactionCategoriesToday = transactions
    .flatMap((transaction) => transactionCategories(transaction))
    .filter((category) => category && !existing.has(category))
    .sort((a, b) => a.localeCompare(b, "id-ID"));
  return [...categories, ...transactionCategoriesToday];
}

const _jsonCache = new Map();

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (!event.key) _jsonCache.clear();
    else _jsonCache.delete(event.key);
  });
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      _jsonCache.delete(key);
      return fallback;
    }
    const cached = _jsonCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value ?? fallback;
    }
    const parsed = JSON.parse(raw);
    _jsonCache.set(key, { raw, value: parsed });
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    const raw = JSON.stringify(value);
    const cached = _jsonCache.get(key);
    if (!cached || cached.raw !== raw || localStorage.getItem(key) !== raw) {
      localStorage.setItem(key, raw);
    }
    _jsonCache.set(key, { raw, value });
  } catch (err) {
    console.error(`[writeJson] Gagal menyimpan key "${key}":`, err);
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]);
}

function normalizeEmployeeRoster(value, fallback = []) {
  const names = Array.isArray(value)
    ? value
    : String(value || "")
        .split("\n")
        .map((name) => name.trim());
  const unique = [];
  names.forEach((name) => {
    if (name && !unique.some((entry) => entry.toLowerCase() === name.toLowerCase())) unique.push(name);
  });
  return unique.length ? unique : fallback;
}

function employeeDeleteKey(name) {
  return stableIdFromName(name || "");
}

function getDeletedEmployeeKeys() {
  const deleted = readJson(storageKeys.deletedEmployees, []);
  return new Set((Array.isArray(deleted) ? deleted : []).map((entry) => entry.key || employeeDeleteKey(entry.name)).filter(Boolean));
}

function filterDeletedEmployees(names) {
  const deleted = getDeletedEmployeeKeys();
  return normalizeEmployeeRoster(names).filter((name) => !deleted.has(employeeDeleteKey(name)));
}

function rememberDeletedEmployee(name) {
  if (!name) return;
  const deleted = readJson(storageKeys.deletedEmployees, []);
  const key = employeeDeleteKey(name);
  const next = (Array.isArray(deleted) ? deleted : []).filter((entry) => (entry.key || employeeDeleteKey(entry.name)) !== key);
  next.unshift({ name, key, deletedAt: new Date().toISOString() });
  writeJson(storageKeys.deletedEmployees, next.slice(0, 200));
}

function forgetDeletedEmployee(name) {
  const key = employeeDeleteKey(name);
  const deleted = readJson(storageKeys.deletedEmployees, []);
  writeJson(
    storageKeys.deletedEmployees,
    (Array.isArray(deleted) ? deleted : []).filter((entry) => (entry.key || employeeDeleteKey(entry.name)) !== key),
  );
}

function getEmployeeRoster() {
  return filterDeletedEmployees(readJson(storageKeys.employees, []));
}

function saveEmployeeRoster(names, { dirty = false } = {}) {
  const roster = filterDeletedEmployees(names);
  writeJson(storageKeys.employees, roster);
  if (dirty) markSettingsDirty();
  return roster;
}

// Khusus untuk data yang datang dari cloud — tulis langsung tanpa filter lokal
// karena cloud sudah mengembalikan data yang sudah bersih (active=true, deleted_at=null)
function applyCloudEmployeeRoster(names) {
  if (!Array.isArray(names) || !names.length) return;
  const unique = [...new Set(names.map((n) => String(n || "").trim()).filter(Boolean))];
  writeJson(storageKeys.employees, unique);
}


function getEmployeeRoles() {
  const roles = readJson(storageKeys.employeeRoles, []);
  return roles.length ? roles : ["karyawan", "helper"];
}

function saveEmployeeRoles(roles, { dirty = true } = {}) {
  const cleanRoles = [...new Set(roles.map((r) => String(r || "").trim().toLowerCase()).filter(Boolean))];
  if (!cleanRoles.includes("karyawan")) {
    cleanRoles.unshift("karyawan");
  }
  writeJson(storageKeys.employeeRoles, cleanRoles);
  if (dirty) markSettingsDirty();
}

function renderEmployeeRolesControls() {
  if (!els.roleList) return;
  const roles = getEmployeeRoles();
  els.roleList.innerHTML = roles
    .map((role) => {
      const isDefault = role === "karyawan" || role === "helper";
      const displayLabel = role === "karyawan" ? "Crew" : role === "helper" ? "Helper" : (role.charAt(0).toUpperCase() + role.slice(1));
      const statusLabel = isDefault ? "Default" : "Kustom";
      const statusClass = isDefault ? "active" : "";
      
      return `
        <article class="employee-list-row ${isDefault ? "active" : ""} ${isDefault ? "leave" : ""}">
          <span>${escapeHtml(displayLabel)}</span>
          <div>
            <small class="employee-row-status ${statusClass}">${statusLabel}</small>
            <button class="secondary-button compact danger-text" data-delete-role="${encodeURIComponent(role)}" type="button" ${isDefault ? "disabled" : ""}>Hapus</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function getEmployeeLeaveMap() {
  const value = readJson(storageKeys.employeeLeaves, {});
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function saveEmployeeLeaveMap(map, { dirty = true } = {}) {
  writeJson(storageKeys.employeeLeaves, map && typeof map === "object" && !Array.isArray(map) ? map : {});
  if (dirty) markSettingsDirty();
}

function isEmployeeOnLeave(name) {
  const row = getEmployeeLeaveMap()[employeeDeleteKey(name)];
  return Boolean(row?.onLeave);
}

function setEmployeeLeaveStatus(name, onLeave) {
  const key = employeeDeleteKey(name);
  if (!key) return;
  const map = getEmployeeLeaveMap();
  if (onLeave) {
    map[key] = { name, onLeave: true, updatedAt: new Date().toISOString() };
  } else {
    delete map[key];
  }
  saveEmployeeLeaveMap(map);
}

function clearEmployeeLeaveStatus(name) {
  setEmployeeLeaveStatus(name, false);
}

function mergeShiftAssignments(listA = [], listB = []) {
  const merged = new Map();
  [...(Array.isArray(listA) ? listA : []), ...(Array.isArray(listB) ? listB : [])].forEach((entry) => {
    if (!entry || !entry.date) return;
    const empId = entry.employeeId || assignmentEmployeeId(entry.employee);
    const shift = normalizeShift(entry.shift || "Shift 1");
    if (!empId || !shift) return;
    const key = `${entry.date}:${empId}:${shift}`;
    const existing = merged.get(key);
    if (
      !existing ||
      (entry.loginAt && !existing.loginAt) ||
      (entry.loginAt && existing.loginAt && new Date(entry.loginAt) > new Date(existing.loginAt))
    ) {
      merged.set(key, { ...entry, employeeId: empId, shift });
    }
  });
  return [...merged.values()].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
}

function getShiftAssignments() {
  return readJson(storageKeys.shiftAssignments, []);
}

function saveShiftAssignments(assignments, options = {}) {
  const clean = (Array.isArray(assignments) ? assignments : []).slice(-200);
  writeJson(storageKeys.shiftAssignments, clean);
  if (options?.dirty !== false) {
    markSettingsDirty();
  }
}

function assignmentEmployeeId(name) {
  if (!name) return "";
  return employeeIdFromName(name);
}

function todayShiftAssignments(today = dateKey()) {
  const assignments = getShiftAssignments().filter((entry) => entry.date === today);
  const resetOverrides = readJson(storageKeys.attendanceResets, []);
  const resetIds = new Set(
    resetOverrides.filter((r) => r.date === today).map((r) => r.employeeId)
  );
  // Kumpulkan transaksi hari ini per karyawan, ambil waktu transaksi paling awal sebagai loginAt fallback
  const todayTransactions = getHistory().filter(
    (entry) => transactionReportDate(entry) === today && entry.employee && entry.employee !== "Owner"
  );
  const earliestTxByEmployee = new Map();
  todayTransactions.forEach((entry) => {
    const empId = entry.employeeId || assignmentEmployeeId(entry.employee);
    if (!empId) return;
    const txTime = entry.createdAt || entry.created_at || "";
    if (!txTime) return;
    const existing = earliestTxByEmployee.get(empId);
    if (!existing || new Date(txTime) < new Date(existing)) {
      earliestTxByEmployee.set(empId, txTime);
    }
  });
  const transactionAssignments = todayTransactions.map((entry) => {
    const empId = entry.employeeId || assignmentEmployeeId(entry.employee);
    return {
      date: today,
      employee: entry.employee,
      employeeId: empId,
      shift: normalizeShift(entry.shift || "Shift 1"),
      loginAt: earliestTxByEmployee.get(empId) || "",
      source: "transaction",
    };
  });
  const byEmployee = new Map();
  // 1. Masukkan transaksi dulu sebagai fallback (kecuali yang sudah di-reset owner)
  transactionAssignments.forEach((entry) => {
    const employeeId = entry.employeeId || assignmentEmployeeId(entry.employee);
    if (!employeeId || !entry.employee || !entry.shift) return;
    if (resetIds.has(employeeId)) return; // skip jika sudah di-reset
    if (!byEmployee.has(employeeId)) {
      byEmployee.set(employeeId, { ...entry, employeeId, shift: normalizeShift(entry.shift) });
    }
  });
  // 2. Timpa dengan assignment login resmi (yang punya loginAt)
  assignments.forEach((entry) => {
    const employeeId = entry.employeeId || assignmentEmployeeId(entry.employee);
    if (!employeeId || !entry.employee || !entry.shift) return;
    byEmployee.set(employeeId, { ...entry, employeeId, shift: normalizeShift(entry.shift) });
  });
  return [...byEmployee.values()];
}

function usedShiftForEmployee(name, today = dateKey()) {
  if (!name) return "";
  const employeeId = assignmentEmployeeId(name);
  return todayShiftAssignments(today).find((entry) => entry.employeeId === employeeId)?.shift || "";
}

function isEmployeeUsedInOtherShift(name, shift = getActiveShift(), today = dateKey()) {
  if (!name) return false;
  const existingShift = usedShiftForEmployee(name, today);
  return Boolean(existingShift && normalizeShift(existingShift) !== normalizeShift(shift));
}

function defaultLoginShift() {
  return autoShiftName();
}

// Baca nilai shift aktif dari input readonly (dataset.shift) atau fallback ke autoShiftName
function getLoginShiftValue() {
  const el = els.loginShift;
  if (!el) return autoShiftName();
  // Input readonly menyimpan nilai canonical di dataset.shift
  return normalizeShift(el.dataset?.shift || el.value || autoShiftName());
}

// Push absensi crew ke cloud — bisa dipakai cashier maupun owner
async function pushCheckinToCloud(employee, shift, dutyRole, loginAt) {
  if (!navigator.onLine || !isLoggedIn() || !employee || employee === "Owner") return;
  const today = dateKey();
  const employeeId = assignmentEmployeeId(employee);
  try {
    await postSupabaseAction("sync-checkin", {
      assignment: {
        date: today,
        employee,
        employeeId,
        shift: normalizeShift(shift),
        dutyRole: normalizeDutyRole(dutyRole),
        loginAt: loginAt instanceof Date ? loginAt.toISOString() : (loginAt || new Date().toISOString()),
      },
    });
  } catch {
    // Gagal push ke cloud — data tetap aman di localStorage, tidak perlu toast
  }
}

function registerShiftAssignment(employee, shift, dutyRole = "karyawan") {
  if (!employee || employee === "Owner") return;
  const today = dateKey();
  const employeeId = assignmentEmployeeId(employee);
  const nextShift = normalizeShift(shift);
  const nextDutyRole = normalizeDutyRole(dutyRole);
  const existingAssignments = getShiftAssignments();
  const assignments = existingAssignments.filter(
    (entry) => !(entry.date === today && (entry.employeeId || assignmentEmployeeId(entry.employee)) === employeeId && normalizeShift(entry.shift) === nextShift),
  );
  const loginAt = new Date().toISOString();
  assignments.push({ date: today, employee, employeeId, shift: nextShift, dutyRole: nextDutyRole, loginAt });
  saveShiftAssignments(assignments, { dirty: true });
  // Hapus reset-override jika crew absen ulang setelah di-reset
  const resets = readJson(storageKeys.attendanceResets, []);
  const clearedResets = resets.filter((r) => !(r.date === today && r.employeeId === employeeId));
  writeJson(storageKeys.attendanceResets, clearedResets);
  // Push loginAt ke cloud — pakai endpoint khusus agar cashier tidak kena block isOwner()
  pushCheckinToCloud(employee, nextShift, nextDutyRole, loginAt).catch(() => null);
  // Tetap coba syncSettingsToCloud untuk owner (tidak efek ke cashier karena ada guard isOwner di dalam)
  syncSettingsToCloud({ force: true }).catch(() => null);
  if (document.querySelector("#staffTodayTable")) {
    renderStaffTodayAttendance();
  }
}

function resetCrewAttendance(name) {
  if (!isOwner() || !name) return;
  const today = dateKey();
  const employeeId = assignmentEmployeeId(name);
  // Hapus shift assignment
  const existing = getShiftAssignments();
  const filtered = existing.filter(
    (entry) =>
      !(
        entry.date === today &&
        (entry.employeeId || assignmentEmployeeId(entry.employee)) === employeeId
      )
  );
  saveShiftAssignments(filtered, { dirty: true });
  // Hapus status libur jika ada
  clearEmployeeLeaveStatus(name);
  // Simpan override reset agar fallback transaksi juga di-block
  const resets = readJson(storageKeys.attendanceResets, []);
  const alreadyReset = resets.some((r) => r.date === today && r.employeeId === employeeId);
  if (!alreadyReset) {
    resets.push({ date: today, employeeId, employee: name });
    writeJson(storageKeys.attendanceResets, resets.slice(-100));
  }
  syncSettingsToCloud({ force: true }).catch(() => null);
  if (document.querySelector("#staffTodayTable")) {
    renderStaffTodayAttendance();
  }
}

function activeEmployeeName() {
  if (!isLoggedIn()) return "";
  if (currentRole() === "owner") return "Owner";
  const auth = getAuth();
  if (auth?.employee) return auth.employee;
  const saved = localStorage.getItem(storageKeys.employee) || "";
  if (saved && !isEmployeeOnLeave(saved)) return saved;
  return getEmployeeRoster().find((name) => !isEmployeeOnLeave(name)) || "";
}

function getAuth() {
  return readJson(storageKeys.auth, null);
}

function currentRole() {
  return getAuth()?.role || "cashier";
}

function isAuthExpired(auth = getAuth(), now = Date.now()) {
  if (!auth?.loggedIn) return false;
  if (!auth.expiresAt) return true;
  return new Date(auth.expiresAt).getTime() <= now;
}

function createAuthSession({ employee, shift, role, dutyRole = "karyawan", token = "" }) {
  const loginAt = new Date();
  return {
    loggedIn: true,
    employee,
    shift: normalizeShift(shift),
    role,
    token,
    dutyRole: role === "cashier" ? normalizeDutyRole(dutyRole, loginAt) : "owner",
    at: loginAt.toISOString(),
    loginAt: loginAt.toISOString(),
    expiresAt: new Date(loginAt.getTime() + sessionTtlMs).toISOString(),
  };
}

function setLoginEmployeeStep(active) {
  state.pendingLogin = active ? state.pendingLogin : null;
  els.loginForm?.classList.toggle("employee-step", active);
  if (active) {
    renderLoginShiftOptions(autoShiftName());
  }
  if (els.loginSubmitBtn) els.loginSubmitBtn.textContent = active ? "Masuk Dashboard" : "Masuk";
  if (els.loginHint) {
    els.loginHint.style.color = "";
    els.loginHint.textContent = active
      ? isHelperDay()
        ? "Pilih crew dan tugas Crew/Helper, lalu masuk dashboard."
        : "Pilih crew yang bertugas, lalu masuk dashboard."
      : "Shift mengikuti jam operasional.";
  }
}

function renderLoginShiftOptions(preferredShift) {
  if (!els.loginShift) return;
  const autoShift = autoShiftName();
  const shift = autoShift; // Selalu ikut jam, abaikan preferredShift
  const label = shift === "Shift 1" ? "Shift 1 (10:00 – 17:00)" : "Shift 2 (17:00 – 23:00)";
  els.loginShift.value = shift;
  els.loginShift.dataset.shift = shift;
  // Untuk tampilan di input readonly gunakan label lengkap
  els.loginShift.setAttribute("data-display", label);
  // Jika element adalah input, tampilkan label; jika select, .value sudah cukup
  if (els.loginShift.tagName === "INPUT") {
    els.loginShift.value = label;
    els.loginShift.dataset.shift = shift;
  }
}

function isOwner() {
  return currentRole() === "owner";
}

function isCashier() {
  return currentRole() === "cashier";
}

function currentDutyRole() {
  const auth = getAuth();
  return isCashier() ? normalizeDutyRole(auth?.dutyRole || "karyawan") : "owner";
}

function activeEmployeeDisplayName(name = activeEmployeeName(), dutyRole = currentDutyRole()) {
  if (!name) return "";
  if (!dutyRole || dutyRole === "karyawan" || dutyRole === "owner") return name;
  const label = dutyRole === "helper" ? "Helper" : (dutyRole.charAt(0).toUpperCase() + dutyRole.slice(1));
  return `${name} (${label})`;
}

function transactionEmployeeDisplay(transaction) {
  return activeEmployeeDisplayName(transaction?.employee || "", transaction?.dutyRole || "karyawan");
}

function renderEmployeeControls() {
  if (els.loginShift && document.activeElement !== els.loginShift) {
    renderLoginShiftOptions();
  }
  const roster = getEmployeeRoster();
  const availableRoster = roster.filter((name) => !isEmployeeOnLeave(name));
  const selectedLoginShift = getLoginShiftValue();
  const helperDay = isHelperDay();
  const selectedDutyRole = normalizeDutyRole(els.loginDutyRole?.value || "karyawan");
  const activeCandidate = activeEmployeeName() || availableRoster[0] || "";
  const active = activeCandidate;
  const owner = isLoggedIn() && isOwner();
  const displayName = !isLoggedIn()
    ? "Belum login"
    : owner
      ? state.activeCashier.employee || "Belum ada kasir aktif"
      : active
        ? activeEmployeeDisplayName(active, selectedDutyRole)
        : "Belum ada crew";
  const badgeLabel = owner
    ? state.activeCashier.online
      ? "Online"
      : "Offline"
    : !navigator.onLine || state.pendingSyncCount
      ? "Sync pending"
      : "Aktif";
  if (!isOwner() && active) localStorage.setItem(storageKeys.employee, active);
  if (!isOwner() && !active) localStorage.removeItem(storageKeys.employee);
  if (els.employeeName) els.employeeName.textContent = displayName;
  if (els.employeeStatusBadge) {
    els.employeeStatusBadge.textContent = badgeLabel;
    els.employeeStatusBadge.dataset.status = owner
      ? state.activeCashier.online
        ? "online"
        : "offline"
      : !navigator.onLine || state.pendingSyncCount
        ? "pending"
        : "active";
  }
  if (els.employeeActiveNote) {
    els.employeeActiveNote.textContent = owner
      ? "Status kasir aktif hanya dipantau oleh akun owner."
      : "Transaksi berikutnya akan memakai nama petugas aktif ini.";
  }
  if (els.employeeList) {
    els.employeeList.innerHTML = roster
      .map((name) => {
        const safeName = escapeHtml(name);
        const encodedName = encodeURIComponent(name);
        const onLeave = isEmployeeOnLeave(name);
        const rowActive = owner ? state.activeCashier.online && state.activeCashier.employee === name : name === active;
        const statusLabel = onLeave ? "Libur" : rowActive ? "Aktif" : "Tidak aktif";
        const statusClass = onLeave ? "leave" : rowActive ? "active" : "";
        return `
          <article class="employee-list-row ${rowActive ? "active" : ""} ${onLeave ? "leave" : ""}">
            <span>${safeName}</span>
            <div>
              <small class="employee-row-status ${statusClass}">${statusLabel}</small>
              <button class="secondary-button compact" data-toggle-employee-leave="${encodedName}" type="button">${onLeave ? "Aktifkan" : "Libur"}</button>
              <button class="secondary-button compact danger-text" data-delete-employee="${encodedName}" type="button" ${roster.length <= 1 ? "disabled" : ""}>Hapus</button>
            </div>
          </article>
        `;
      })
      .join("");
  }
  if (els.loginEmployee) {
    const selectedLoginShift = getLoginShiftValue();
    const options = roster.length
      ? roster.map((name) => {
          const usedShift = usedShiftForEmployee(name);
          const onLeave = isEmployeeOnLeave(name);
          const isUsedInOther = Boolean(usedShift && normalizeShift(usedShift) !== selectedLoginShift);
          const isUsedInSameShift = Boolean(usedShift && normalizeShift(usedShift) === selectedLoginShift);
          // Hanya disable jika libur atau sudah bertugas di shift LAIN pada hari ini.
          // Karyawan yang bertugas di shift yang sama tetap diizinkan login.
          const disabled = onLeave || isUsedInOther;
          let label = name;
          if (onLeave) {
            label = `${name} (libur)`;
          } else if (isUsedInOther) {
            label = `${name} (sudah di ${usedShift})`;
          } else if (isUsedInSameShift) {
            label = `${name} (bertugas)`;
          }
          const option = new Option(label, name);
          option.disabled = disabled;
          return option;
        })
      : [new Option("Belum ada crew", "")];
    if (!roster.length) options[0].disabled = true;
    els.loginEmployee.replaceChildren(...options);
    const selectable = options.find((option) => !option.disabled);
    const onDutyInThisShift = options.find((opt) => !opt.disabled && opt.text.includes("(bertugas)"));
    const activeIsSelectable = active && options.some((opt) => opt.value === active && !opt.disabled);
    els.loginEmployee.value = activeIsSelectable ? active : (onDutyInThisShift?.value || selectable?.value || "");
  }
  const roles = getEmployeeRoles();
  const showDutyRole = roles.length > 1;
  els.loginForm?.classList.toggle("helper-day", showDutyRole);
  if (els.loginDutyRoleWrap) els.loginDutyRoleWrap.hidden = !showDutyRole;
  if (els.loginDutyRole) {
    const options = roles.map((role) => {
      const label = role === "helper" ? "Helper" : role === "karyawan" ? "Crew" : (role.charAt(0).toUpperCase() + role.slice(1));
      return new Option(label, role);
    });
    const currentVal = els.loginDutyRole.value || selectedDutyRole;
    els.loginDutyRole.replaceChildren(...options);
    els.loginDutyRole.value = roles.includes(currentVal) ? currentVal : "karyawan";
    els.loginDutyRole.disabled = false;
  }
}

function initAuth() {
  const auth = getAuth();
  renderEmployeeControls();
  if (auth?.loggedIn && (!auth.token || isAuthExpired(auth))) {
    localStorage.removeItem(storageKeys.auth);
    setLoginEmployeeStep(false);
    document.body.classList.add("locked");
    setTimeout(() => els.loginUsername?.focus(), 50);
    toast("Sesi login habis. Silakan masuk lagi.", "error");
  } else if (!auth?.loggedIn) {
    setLoginEmployeeStep(false);
    document.body.classList.add("locked");
    setTimeout(() => els.loginUsername?.focus(), 50);
  } else {
    if (auth.role !== "owner" && auth.employee) localStorage.setItem(storageKeys.employee, auth.employee);
    localStorage.setItem(storageKeys.activeShift, normalizeShift(auth.shift));
    renderEmployeeControls();
  }
  applyAccessControls();
}

function ensureDeviceId() {
  let deviceId = localStorage.getItem(storageKeys.deviceId);
  if (deviceId) return deviceId;
  deviceId = window.crypto?.randomUUID ? window.crypto.randomUUID() : `device-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  localStorage.setItem(storageKeys.deviceId, deviceId);
  return deviceId;
}

async function checkOtherActiveDevice(employee) {
  if (!navigator.onLine) return { otherActive: false };
  return postSupabaseAction("device-presence", {
    deviceId: ensureDeviceId(),
    employee,
    checkOnly: true,
  });
}

async function confirmLoginDevice(employee) {
  try {
    const result = await checkOtherActiveDevice(employee);
    if (!result?.otherActive) return true;
    const activeEmployee = result.activeDevice?.employee || "petugas lain";
    return window.confirm(`Kasir sedang aktif di device lain oleh ${activeEmployee}. Lanjutkan login di device ini?`);
  } catch {
    return true;
  }
}

async function preloadEmployeesForLogin() {
  if (!navigator.onLine) return false;
  try {
    const data = await postSupabaseAction("bootstrap-data");
    if (Array.isArray(data?.employees)) applyCloudEmployeeRoster(data.employees);
    if (data?.settingsFound && data.settings && typeof data.settings === "object") {
      applyCloudSettings(data.settings);
      clearSettingsDirty();
    }
    return Array.isArray(data?.employees) && data.employees.length > 0;
  } catch {}
  return false;
}
// ─── Check-In Confirmation Screen ────────────────────────────────────────────

let _checkinTimer = null;

function showCheckinScreen(employee, shift, loginAt = new Date()) {
  const screen = document.querySelector("#checkinScreen");
  if (!screen) return;

  // Isi konten
  const nameEl = document.querySelector("#checkinName");
  const timeEl = document.querySelector("#checkinTime");
  const shiftBadgeEl = document.querySelector("#checkinShiftBadge");
  const countdownEl = document.querySelector("#checkinCountdown");

  if (nameEl) nameEl.textContent = `Selamat datang, ${employee}!`;
  if (timeEl) {
    timeEl.textContent = loginAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  }
  if (shiftBadgeEl) {
    const isShift1 = normalizeShift(shift) === "Shift 1";
    const icon = isShift1 ? "ph-sun" : "ph-moon";
    const timeRange = isShift1 ? "10.00–17.00" : "17.00–23.00";
    shiftBadgeEl.className = `checkin-shift-badge ${isShift1 ? "checkin-shift-badge--1" : "checkin-shift-badge--2"}`;
    shiftBadgeEl.innerHTML = `<i class="ph ${icon}"></i> ${escapeHtml(shift)} · ${timeRange}`;
  }

  // Tampilkan screen
  screen.hidden = false;
  screen.style.display = "flex";
  screen.classList.remove("checkin-exit");
  requestAnimationFrame(() => screen.classList.add("checkin-visible"));

  // Countdown 5 detik
  let count = 5;
  if (countdownEl) countdownEl.textContent = count;
  clearInterval(_checkinTimer);
  _checkinTimer = setInterval(() => {
    count--;
    if (countdownEl) countdownEl.textContent = count;
    if (count <= 0) {
      clearInterval(_checkinTimer);
      dismissCheckinScreen();
    }
  }, 1000);
}

function dismissCheckinScreen() {
  clearInterval(_checkinTimer);
  const screen = document.querySelector("#checkinScreen");
  if (!screen || screen.hidden) return;
  screen.classList.add("checkin-exit");
  screen.addEventListener("animationend", () => {
    screen.hidden = true;
    screen.style.display = "none";
    screen.classList.remove("checkin-visible", "checkin-exit");
  }, { once: true });
}

// ─────────────────────────────────────────────────────────────────────────────

async function finishLogin(role, employee, shift, dutyRole = "karyawan", token = "") {
  const normalizedDutyRole = role === "cashier" ? normalizeDutyRole(dutyRole) : "owner";
  if (role === "cashier" && !employee) {
    toast("Pilih crew dulu. Jika kosong, tambahkan dari akun Owner.");
    return false;
  }
  if (role === "cashier" && isEmployeeOnLeave(employee)) {
    toast(`${employee} sedang libur. Pilih crew lain.`);
    renderEmployeeControls();
    return false;
  }
  if (role === "cashier" && isEmployeeUsedInOtherShift(employee, shift)) {
    toast(`${employee} sudah bertugas di ${usedShiftForEmployee(employee)} hari ini. Pilih crew lain.`);
    renderEmployeeControls();
    return false;
  }
  const confirmed = role === "owner" ? true : await confirmLoginDevice(employee);
  if (!confirmed) {
    els.loginPassword.value = "";
    toast("Login dibatalkan.");
    return false;
  }
  if (role === "cashier") localStorage.setItem(storageKeys.employee, employee);
  localStorage.setItem(storageKeys.activeShift, shift);
  writeJson(storageKeys.auth, createAuthSession({ employee, shift, role, dutyRole: normalizedDutyRole, token: token || state.pendingLogin?.token || getAuth()?.token || "" }));
  if (role === "cashier") registerShiftAssignment(employee, shift, normalizedDutyRole);

  // Tarik data cloud dengan batas waktu maksimal 3 detik, selebihnya lanjut di background
  if (navigator.onLine) {
    await Promise.race([
      syncCloudData(),
      new Promise(resolve => setTimeout(resolve, 3000))
    ]);
  } else {
    syncCloudData();
  }

  setLoginEmployeeStep(false);
  renderEmployeeControls();
  applyAccessControls();
  document.body.classList.remove("locked");
  els.loginPassword.value = "";
  setActiveView("pos");
  if (role === "cashier") {
    showCheckinScreen(employee, shift, new Date());
  } else {
    toast("Masuk sebagai Owner.");
  }
  updateDevicePresence().catch(() => null);
  if (role === "owner") refreshActiveCashierPresence().catch(() => null);
  document.dispatchEvent(new CustomEvent("kasirmigi:loggedin", { detail: { role, employee } }));
  
  return true;
}

async function login(event) {
  event.preventDefault();
  
  if (state.pendingLogin?.role === "cashier") {
    const employee = els.loginEmployee?.value || getEmployeeRoster()[0] || "";
    const prevText = els.loginSubmitBtn.textContent;
    els.loginSubmitBtn.disabled = true;
    els.loginSubmitBtn.textContent = "Loading";
    els.loginSubmitBtn.classList.add("btn-loading");
    
    const success = await finishLogin("cashier", employee, getLoginShiftValue(), els.loginDutyRole?.value || "karyawan", state.pendingLogin.token || "");
    if (!success) {
      els.loginSubmitBtn.disabled = false;
      els.loginSubmitBtn.textContent = prevText;
      els.loginSubmitBtn.classList.remove("btn-loading");
    }
    return;
  }

  const username = els.loginUsername.value.trim();
  const password = els.loginPassword.value;
  els.loginSubmitBtn.disabled = true;
  els.loginSubmitBtn.textContent = "Loading";
  els.loginSubmitBtn.classList.add("btn-loading");

  try {
    const loginResult = await postSupabaseAction("login", { username, password });
    const role = loginResult.role;
    const token = loginResult.token || "";
    const shift = autoShiftName();
    
    if (role === "owner") {
      await finishLogin("owner", "Owner", shift, "owner", token);
      // Wait for navigation, don't revert button
      return;
    }

    state.pendingLogin = { role: "cashier", token, checkedAt: new Date().toISOString() };
    await preloadEmployeesForLogin();
    renderEmployeeControls();
    setLoginEmployeeStep(true); // this resets text
    if (!els.loginEmployee?.value) {
      toast("Daftar crew belum tersedia. Tambahkan crew dari akun Owner.");
      renderEmployeeControls();
    }
  } catch {
    setLoginEmployeeStep(false);
    els.loginHint.textContent = "Username atau password salah.";
    els.loginHint.style.color = "var(--danger)";
    els.loginPassword.value = "";
    els.loginPassword.focus();
  } finally {
    els.loginSubmitBtn.disabled = false;
    els.loginSubmitBtn.classList.remove("btn-loading");
  }
}


async function recordLogoutSession(auth = getAuth()) {
  if (!navigator.onLine || !auth?.loggedIn) return;
  await postSupabaseAction("device-presence", {
    deviceId: ensureDeviceId(),
    employee: auth.employee || activeEmployeeName(),
    role: auth.role || currentRole(),
    logout: true,
  });
}

function logout({ remote = false } = {}) {
  const auth = getAuth();
  if (!remote) {
    recordLogoutSession(auth).catch(() => null);
    localStorage.setItem(storageKeys.logoutSignal, JSON.stringify({ at: new Date().toISOString(), employee: auth?.employee || "", role: auth?.role || "" }));
  }
  localStorage.removeItem(storageKeys.auth);
  setLoginEmployeeStep(false);
  document.body.classList.add("locked");
  els.loginPassword.value = "";
  renderEmployeeControls();
  applyAccessControls();
  setTimeout(() => els.loginUsername?.focus(), 50);
  toast("Kasir logout.");
  document.dispatchEvent(new CustomEvent("kasirmigi:loggedout"));
}

function isLoggedIn() {
  const auth = getAuth();
  if (!auth?.loggedIn) return false;
  if (!auth.token) {
    localStorage.removeItem(storageKeys.auth);
    document.body.classList.add("locked");
    return false;
  }
  if (!isAuthExpired(auth)) return true;
  localStorage.removeItem(storageKeys.auth);
  document.body.classList.add("locked");
  return false;
}

function enforceCurrentEmployeeAvailability() {
  const auth = getAuth();
  if (!auth?.loggedIn || auth.role !== "cashier") return false;
  const employeeAvailable = auth.employee && getEmployeeRoster().includes(auth.employee) && !isEmployeeOnLeave(auth.employee);
  if (employeeAvailable) return false;
  const employee = auth.employee || "Crew";
  logout({ remote: true });
  toast(`${employee} dinonaktifkan atau dijadwalkan libur oleh Owner. Silakan login dengan petugas aktif.`);
  return true;
}

function updateAuthShift(shift) {
  const auth = getAuth();
  const nextShift = normalizeShift(shift);
  localStorage.setItem(storageKeys.activeShift, nextShift);
  if (!auth?.loggedIn || auth.shift === nextShift) return false;
  writeJson(storageKeys.auth, { ...auth, shift: nextShift, shiftedAt: new Date().toISOString() });
  return true;
}

function sessionStartedBeforeHour(auth, now, hour) {
  const boundary = new Date(now);
  boundary.setHours(hour, 0, 0, 0);
  const loginAt = new Date(auth?.loginAt || auth?.at || 0);
  return Number.isNaN(loginAt.getTime()) || loginAt < boundary;
}

function syncActiveShiftWithClock(now = new Date()) {
  const auth = getAuth();
  if (!auth?.loggedIn) return false;
  const automaticShift = autoShiftName(now);
  const minuteOfDay = now.getHours() * 60 + now.getMinutes();
  if (
    auth.role === "cashier" &&
    normalizeShift(auth.shift) === "Shift 2" &&
    minuteOfDay >= 23 * 60 &&
    sessionStartedBeforeHour(auth, now, 23)
  ) {
    const closingKey = `${dateKey(now)}:tutup`;
    if (state.shiftTransitionHandled !== closingKey) {
      state.shiftTransitionHandled = closingKey;
      handleShiftAutoLogout({
        message: "Shift 2 selesai. Silakan login kembali jika toko masih beroperasi.",
      });
    }
    return false;
  }
  if (normalizeShift(auth.shift) === automaticShift) return false;
  localStorage.setItem(storageKeys.activeShift, automaticShift);
  if (auth.role === "cashier") {
    const transitionKey = `${dateKey(now)}:${automaticShift}`;
    if (state.shiftTransitionHandled !== transitionKey) {
      state.shiftTransitionHandled = transitionKey;
      handleShiftAutoLogout({
        message: `${normalizeShift(auth.shift)} selesai. Silakan login ulang dan pilih petugas ${automaticShift}.`,
      });
    }
    return false;
  }
  return updateAuthShift(automaticShift);
}

function shiftSummaryLines(shift = getActiveShift(), date = dateKey()) {
  const transactions = getHistory().filter((entry) => transactionReportDate(entry) === date && transactionShift(entry) === shift);
  const normal = revenueTransactions(transactions);
  const staffDrinks = transactions.filter(isStaffDrinkTransaction);
  const paymentTotals = paymentTotalsFor(normal);
  const discount = normal.reduce((sum, entry) => sum + Number(entry.discountTotal || 0), 0);
  return [
    `Summary ${shift}`,
    `Petugas: ${activeEmployeeName()}`,
    `Total transaksi: ${normal.length}`,
    ...paymentReportMethods().map((method) => `${method}: ${money(paymentTotals.get(method) || 0)}`),
    `Staff Drink: ${staffDrinks.length}`,
    `Diskon: ${money(discount)}`,
  ];
}

function dayTransactions(date = dateKey()) {
  const source = analyticsSourceForDate(date);
  return source.filter((entry) => transactionReportDate(entry) === date);
}

function shiftReportText(shift, reportDateValue = dateKey()) {
  const reportDate = new Date(`${reportDateValue}T12:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const transactions = dayTransactions(reportDateValue).filter((entry) => transactionShift(entry) === shift);
  const normal = revenueTransactions(transactions);
  const staffDrinks = transactions.filter(isStaffDrinkTransaction);
  const revenue = normal.reduce((sum, entry) => sum + Number(entry.grandTotal || 0), 0);
  const paymentTotals = paymentTotalsFor(normal);
  const discount = normal.reduce((sum, entry) => sum + Number(entry.discountTotal || 0), 0);
  const employees = [...new Set(transactions.map(transactionEmployeeDisplay).filter(Boolean))];
  const itemCount = normal.reduce((sum, entry) => sum + entry.items.reduce((inner, item) => inner + item.qty, 0), 0);
  const dailyCash = getDailyCashReport(reportDateValue);

  return [
    `Laporan ${shift}`,
    reportDate,
    "",
    `Petugas: ${employees.length ? employees.join(", ") : "-"}`,
    `Total Penjualan: ${money(revenue)}`,
    `Transaksi Normal: ${normal.length}`,
    `Item terjual: ${itemCount}`,
    ...paymentReportMethods().map((method) => `${method}: ${money(paymentTotals.get(method) || 0)}`),
    `Total Diskon: ${money(discount)}`,
    `Staff Drink: ${staffDrinks.length}`,
    ...(shift === "Shift 2" ? [`Kas Harian untuk Kembalian: ${dailyCash ? money(dailyCash.amount) : "-"}`] : []),
    ...closingChecklistReportLines(reportDateValue, shift),
  ].join("\n");
}

function openWhatsAppReport(text) {
  window.open(`https://wa.me/?text=${encodeURIComponent(["*Kopi Migi*", "", text].join("\n"))}`, "_blank", "noopener");
}

// ================================================================
//  PENJUALAN ONLINE (WA) + INVOICE PNG QRIS
// ================================================================

function isOnlineInvoiceTransaction(transaction) {
  return Boolean(transaction && transaction.channel === "Online");
}

function isOnlineInvoiceCreateMode() {
  return state.orderChannel === "Online" && !state.payingDraftMode && state.orderType !== "staff_drink";
}

function onlineInvoiceTotal(transaction = {}) {
  const shippingFee = Math.max(0, Number(transaction?.shippingFee || 0));
  return Number(transaction?.grandTotal || 0) + shippingFee;
}

function normalizeWhatsappPhone(raw = "") {
  const digits = String(raw || "").replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

function getOnlineCustomerPhones() {
  const stored = readJson(storageKeys.onlineCustomerPhones, {});
  return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
}

function rememberOnlineCustomerPhone(customerName, phone) {
  const cleanName = String(customerName || "").trim();
  const cleanPhone = String(phone || "").trim();
  const lowerName = cleanName.toLowerCase();
  if (!cleanPhone || !lowerName || lowerName === "teman migi" || lowerName === "walk-in") return;
  const map = getOnlineCustomerPhones();
  map[lowerName] = {
    name: cleanName,
    phone: cleanPhone,
    updatedAt: new Date().toISOString(),
  };
  const trimmed = Object.fromEntries(
    Object.entries(map)
      .sort((a, b) => (Date.parse(b[1]?.updatedAt || "") || 0) - (Date.parse(a[1]?.updatedAt || "") || 0))
      .slice(0, 500),
  );
  writeJson(storageKeys.onlineCustomerPhones, trimmed);
  markSettingsDirty();
}

function lookupOnlineCustomerPhone(customerName = "") {
  const lowerName = String(customerName || "").trim().toLowerCase();
  if (!lowerName || lowerName === "teman migi" || lowerName === "walk-in") return "";
  return String(getOnlineCustomerPhones()[lowerName]?.phone || "");
}

function setOnlineOrderFieldValues(data = {}) {
  if (els.onlineCustomerPhone) els.onlineCustomerPhone.value = String(data?.customerPhone || "").trim();
  if (els.onlineShippingAddress) els.onlineShippingAddress.value = String(data?.shippingAddress || "").trim();
  if (els.onlineShippingFee) {
    const fee = Number(data?.shippingFee || 0);
    els.onlineShippingFee.value = fee > 0 ? String(fee) : "";
  }
}

function onlineOrderDetails(existingDraft = null) {
  if (state.orderChannel !== "Online") return {};
  const customerPhone = String(els.onlineCustomerPhone?.value || "").trim();
  const shippingAddress = String(els.onlineShippingAddress?.value || "").trim();
  const rawFee = Number(els.onlineShippingFee?.value || 0);
  const shippingFee = Number.isFinite(rawFee) && rawFee > 0 ? Math.round(rawFee) : 0;
  return {
    customerPhone,
    shippingAddress,
    shippingFee,
    ...(existingDraft?.invoiceSentAt ? { invoiceSentAt: existingDraft.invoiceSentAt } : {}),
    ...(Number(existingDraft?.reminderCount || 0) > 0 ? { reminderCount: Number(existingDraft.reminderCount) } : {}),
  };
}

function syncOnlineOrderFields() {
  const isOnlineOrder = state.orderChannel === "Online";
  const createMode = isOnlineInvoiceCreateMode();
  if (els.onlineOrderFields) els.onlineOrderFields.hidden = !createMode;
  if (createMode && !state.activeDraftId && els.onlineCustomerPhone && !els.onlineCustomerPhone.value.trim()) {
    const name = els.orderCustomerName?.value || els.customerName?.value || "";
    const remembered = lookupOnlineCustomerPhone(name);
    if (remembered) els.onlineCustomerPhone.value = remembered;
  }

  if (createMode) {
    if (els.paymentMethods) els.paymentMethods.hidden = true;
    if (els.paidAmountWrap) els.paidAmountWrap.hidden = true;
    if (els.quickCashRow) els.quickCashRow.hidden = true;
    if (els.changeLine) els.changeLine.hidden = true;
    if (els.checkoutWifiLine) els.checkoutWifiLine.hidden = true;
    els.paidAmount?.removeAttribute("aria-invalid");
  } else {
    if (els.paidAmountWrap) els.paidAmountWrap.hidden = false;
    if (els.changeLine) els.changeLine.hidden = false;
    syncCheckoutWifiOption({ reset: false });
  }

  if (els.billOrderBtn) els.billOrderBtn.hidden = createMode;
  if (!state.orderProcessing) {
    const submitButton = els.orderForm?.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.textContent = createMode
        ? (state.activeDraftId ? "Update & Buat Invoice" : "Buat Invoice")
        : (submitButton.dataset.idleText || "Bayar & Cetak");
    }
  }

  const rawFee = isOnlineOrder ? Number(els.onlineShippingFee?.value || 0) : 0;
  const shippingFee = Number.isFinite(rawFee) && rawFee > 0 ? Math.round(rawFee) : 0;
  const showShipping = isOnlineOrder && shippingFee > 0;
  if (els.shippingLine) els.shippingLine.hidden = !showShipping;
  if (els.shippingFeeTotal) els.shippingFeeTotal.textContent = money(shippingFee);
  if (els.invoiceGrandLine) els.invoiceGrandLine.hidden = !showShipping;
  if (els.invoiceGrandTotal) els.invoiceGrandTotal.textContent = money(totals().grandTotal + shippingFee);
}

function onlineOrderMetaHtml(transaction = {}) {
  const parts = [];
  const shippingFee = Math.max(0, Number(transaction?.shippingFee || 0));
  if (shippingFee > 0) {
    parts.push(`Ongkir ${money(shippingFee)} · Total tagihan <strong>${money(onlineInvoiceTotal(transaction))}</strong>`);
  }
  if (transaction.customerPhone) {
    parts.push(`HP/WA: ${escapeHtml(transaction.customerPhone)}`);
  }
  if (transaction.shippingAddress) {
    parts.push(`Alamat: ${escapeHtml(transaction.shippingAddress)}`);
  }
  const badges = [];
  if (transaction.invoiceSentAt) {
    const sentTime = new Date(transaction.invoiceSentAt).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    const reminderText = Number(transaction.reminderCount || 0) > 0 ? ` · Pengingat ${Number(transaction.reminderCount)}x` : "";
    badges.push(`<span class="invoice-sent-badge"><i class="ph ph-check" aria-hidden="true"></i> Invoice terkirim ${escapeHtml(sentTime)}${escapeHtml(reminderText)}</span>`);
  }
  if (!parts.length && !badges.length) return "";
  return [
    parts.length ? `<p class="online-order-meta">${parts.join(" · ")}</p>` : "",
    badges.length ? `<p class="online-order-meta">${badges.join(" ")}</p>` : "",
  ].join("");
}

function loadInvoiceImageAsset(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src}`));
    img.src = src;
  });
}

function wrapCanvasText(ctx, text, maxWidth) {
  const rawLines = String(text || "").split(/\r?\n/);
  const lines = [];
  rawLines.forEach((rawLine) => {
    const words = rawLine.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    let current = "";
    words.forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
        return;
      }
      if (current) lines.push(current);
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
        return;
      }
      // Split kata yang terlalu panjang agar tidak melewati batas
      let chunk = "";
      for (const ch of word) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      current = chunk;
    });
    if (current) lines.push(current);
  });
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
  }
  ctx.closePath();
}

async function generateOnlineInvoiceImage(transaction) {
  const [qrisImg, logoImg] = await Promise.all([
    loadInvoiceImageAsset("/assets/qris-migi.jpg"),
    loadInvoiceImageAsset("/assets/logo-miginew-transparent.png").catch(() => null),
  ]);

  const width = 760;
  const padX = 44;
  const contentW = width - padX * 2;
  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");

  const orderCode = String(transaction?.orderCode || transaction?.id || "-");
  const dateLabel = new Date(transaction?.createdAt || Date.now()).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const customerName = String(transaction?.customer || "Teman Migi").trim() || "Teman Migi";
  const customerPhone = String(transaction?.customerPhone || "").trim();
  const shippingAddress = String(transaction?.shippingAddress || "").trim();

  mCtx.font = "500 20px 'DM Sans', system-ui, sans-serif";
  const addressLines = shippingAddress ? wrapCanvasText(mCtx, `Alamat: ${shippingAddress}`, contentW) : [];

  const mergedItems = mergeLineItems(transaction?.items || []);
  const itemLayouts = mergedItems.map((item) => {
    mCtx.font = "700 21px 'DM Sans', system-ui, sans-serif";
    const nameLines = wrapCanvasText(mCtx, item.name || "Item", 390);
    mCtx.font = "500 17px 'DM Sans', system-ui, sans-serif";
    const noteLines = item.notes ? wrapCanvasText(mCtx, `Catatan: ${item.notes}`, 390) : [];
    const blockHeight = Math.max(58, nameLines.length * 26 + 24 + (noteLines.length ? noteLines.length * 22 + 4 : 0) + 14);
    return { item, nameLines, noteLines, blockHeight };
  });

  const subtotal = Number(transaction?.subtotal ?? transaction?.originalTotal ?? transaction?.grandTotal ?? 0);
  const discountTotal = Math.max(0, Number(transaction?.discountTotal || 0));
  const shippingFee = Math.max(0, Number(transaction?.shippingFee || 0));
  const invoiceTotal = onlineInvoiceTotal(transaction);

  const headerH = 128;
  const customerH = 68 + (customerPhone ? 28 : 0) + addressLines.length * 26 + 20;
  const tableHeaderH = 42;
  const itemsH = itemLayouts.reduce((sum, entry) => sum + entry.blockHeight, 0) || 64;
  const summaryRows = 1 + (discountTotal > 0 ? 1 : 0) + (shippingFee > 0 ? 1 : 0);
  const summaryH = summaryRows * 32 + 78;
  const qrisCardH = 524;
  const footerH = 68;
  const totalHeight = 12 + headerH + customerH + tableHeaderH + itemsH + summaryH + qrisCardH + footerH + 24;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext("2d");

  // White background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, totalHeight);

  // Top brand strip
  ctx.fillStyle = "#00349b";
  ctx.fillRect(0, 0, width, 12);

  let y = 40;
  // Header: Logo + Brand on left, INVOICE badge + code + date on right
  if (logoImg) {
    ctx.drawImage(logoImg, padX, y, 64, 64);
  }
  const brandX = logoImg ? padX + 80 : padX;
  ctx.fillStyle = "#121424";
  ctx.font = "800 30px 'DM Sans', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("KOPI MIGI", brandX, y + 42);

  // INVOICE pill
  const badgeW = 132;
  const badgeH = 34;
  drawRoundedRect(ctx, width - padX - badgeW, y, badgeW, badgeH, 17);
  ctx.fillStyle = "#e7f8ee";
  ctx.fill();
  ctx.fillStyle = "#0f6b39";
  ctx.font = "800 17px 'DM Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("INVOICE", width - padX - badgeW / 2, y + 23);

  ctx.textAlign = "right";
  ctx.fillStyle = "#121424";
  ctx.font = "700 20px 'DM Mono', ui-monospace, monospace";
  ctx.fillText(orderCode, width - padX, y + 60);
  ctx.fillStyle = "#707692";
  ctx.font = "500 17px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(dateLabel, width - padX, y + 84);

  y += headerH - 22;
  ctx.strokeStyle = "#e6e1f1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.stroke();

  // Customer info
  y += 28;
  ctx.textAlign = "left";
  ctx.fillStyle = "#707692";
  ctx.font = "700 15px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("KEPADA", padX, y);
  y += 28;
  ctx.fillStyle = "#121424";
  ctx.font = "800 24px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(customerName, padX, y);
  y += 28;
  if (customerPhone) {
    ctx.fillStyle = "#0f6b39";
    ctx.font = "600 19px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(`HP/WA: ${customerPhone}`, padX, y);
    y += 28;
  }
  if (addressLines.length) {
    ctx.fillStyle = "#3f445c";
    ctx.font = "500 20px 'DM Sans', system-ui, sans-serif";
    addressLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 26;
    });
  }
  y += 14;

  // Items table header
  drawRoundedRect(ctx, padX, y, contentW, tableHeaderH, 8);
  ctx.fillStyle = "#f4f6fb";
  ctx.fill();
  ctx.fillStyle = "#525872";
  ctx.font = "700 16px 'DM Sans', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("PESANAN", padX + 14, y + 27);
  ctx.textAlign = "center";
  ctx.fillText("QTY", padX + 455, y + 27);
  ctx.textAlign = "right";
  ctx.fillText("JUMLAH", width - padX - 14, y + 27);
  y += tableHeaderH;

  // Items rows
  if (!itemLayouts.length) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#707692";
    ctx.font = "500 19px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("Tidak ada item", padX + 14, y + 36);
    y += 64;
  } else {
    itemLayouts.forEach(({ item, nameLines, noteLines, blockHeight }, idx) => {
      let iy = y + 28;
      ctx.textAlign = "left";
      ctx.fillStyle = "#121424";
      ctx.font = "700 21px 'DM Sans', system-ui, sans-serif";
      nameLines.forEach((line) => {
        ctx.fillText(line, padX + 14, iy);
        iy += 26;
      });
      ctx.fillStyle = "#707692";
      ctx.font = "500 17px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(`@ ${money(item.price)}`, padX + 14, iy);
      iy += 22;
      if (noteLines.length) {
        ctx.fillStyle = "#0b4db3";
        noteLines.forEach((line) => {
          ctx.fillText(line, padX + 14, iy);
          iy += 22;
        });
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "#121424";
      ctx.font = "700 21px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(`${item.qty}x`, padX + 455, y + 30);

      ctx.textAlign = "right";
      ctx.fillStyle = "#121424";
      ctx.font = "700 21px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(money(Number(item.price || 0) * Number(item.qty || 0)), width - padX - 14, y + 30);

      y += blockHeight;
      if (idx < itemLayouts.length - 1) {
        ctx.strokeStyle = "#f0edf7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX + 10, y);
        ctx.lineTo(width - padX - 10, y);
        ctx.stroke();
      }
    });
  }

  // Divider before summary
  ctx.strokeStyle = "#e6e1f1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, y + 6);
  ctx.lineTo(width - padX, y + 6);
  ctx.stroke();
  y += 28;

  const drawSummaryRow = (label, value, color = "#3f445c") => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#525872";
    ctx.font = "600 20px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(label, padX + 8, y);
    ctx.textAlign = "right";
    ctx.fillStyle = color;
    ctx.font = "700 20px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(value, width - padX - 8, y);
    y += 32;
  };

  drawSummaryRow("Subtotal Produk", money(subtotal));
  if (discountTotal > 0) drawSummaryRow("Diskon", `-${money(discountTotal)}`, "#c62828");
  if (shippingFee > 0) drawSummaryRow("Ongkir", money(shippingFee));

  // Total Bar
  y += 4;
  drawRoundedRect(ctx, padX, y, contentW, 56, 12);
  ctx.fillStyle = "#00349b";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 21px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("TOTAL BAYAR", padX + 20, y + 36);
  ctx.textAlign = "right";
  ctx.font = "800 28px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(money(invoiceTotal), width - padX - 20, y + 38);
  y += 76;

  // QRIS Card
  drawRoundedRect(ctx, padX, y, contentW, qrisCardH, 16);
  ctx.fillStyle = "#f8f9fc";
  ctx.fill();
  ctx.strokeStyle = "#e6e1f1";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#121424";
  ctx.font = "800 20px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("PEMBAYARAN VIA QRIS", width / 2, y + 36);
  ctx.fillStyle = "#525872";
  ctx.font = "600 16px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("Kopi Migi · NMID: ID1026518224344 · A01", width / 2, y + 62);

  // Pure white QR container
  const qrBoxSize = 364;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = y + 80;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 12);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#e6e1f1";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Crop exact QR bounding box + quiet zone from assets/qris-migi.jpg (721x1024 -> 164..557, 301..694)
  const iw = qrisImg.naturalWidth || qrisImg.width || 721;
  const ih = qrisImg.naturalHeight || qrisImg.height || 1024;
  const sx = Math.round((164 / 721) * iw);
  const sy = Math.round((301 / 1024) * ih);
  const sw = Math.round((393 / 721) * iw);
  const sh = Math.round((393 / 1024) * ih);
  const drawSize = 340;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qrisImg, sx, sy, sw, sh, qrBoxX + (qrBoxSize - drawSize) / 2, qrBoxY + (qrBoxSize - drawSize) / 2, drawSize, drawSize);
  ctx.imageSmoothingEnabled = prevSmooth;

  // Nominal callout pill
  const pillW = Math.min(contentW - 48, 430);
  const pillX = (width - pillW) / 2;
  const pillY = qrBoxY + qrBoxSize + 18;
  drawRoundedRect(ctx, pillX, pillY, pillW, 42, 21);
  ctx.fillStyle = "#e7f8ee";
  ctx.fill();
  ctx.fillStyle = "#0f6b39";
  ctx.font = "800 20px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(`Masukkan nominal: ${money(invoiceTotal)}`, width / 2, pillY + 28);

  y += qrisCardH + 34;

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "#525872";
  ctx.font = "600 17px 'DM Sans', system-ui, sans-serif";
  ctx.fillText("Silakan kirim bukti pembayaran ke chat ini. Terima kasih!", width / 2, y);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Gagal membuat gambar invoice.");
  const dataUrl = canvas.toDataURL("image/png");
  const safeCode = orderCode.replace(/[^a-zA-Z0-9_-]/g, "-");
  return {
    blob,
    dataUrl,
    filename: `Invoice-KopiMigi-${safeCode}.png`,
  };
}

function buildOnlineInvoiceCaption(transaction = {}, isReminder = false) {
  const rawName = String(transaction?.customer || "").trim();
  const lowerName = rawName.toLowerCase();
  const hasCustomName = Boolean(rawName && lowerName !== "teman migi" && lowerName !== "walk-in");
  const greeting = hasCustomName ? `Halo Kak ${rawName}` : "Halo Kak";
  const itemSummary = mergeLineItems(transaction?.items || [])
    .map((item) => (Number(item.qty || 1) > 1 ? `${item.qty}x ${item.name}` : item.name))
    .filter(Boolean)
    .join(", ");
  const total = money(onlineInvoiceTotal(transaction));
  if (isReminder) {
    return itemSummary
      ? `${greeting}, izin follow up pesanan ${itemSummary} (${total}) ya. QRIS-nya ada di gambar, makasih 🙏`
      : `${greeting}, izin follow up pesanannya (${total}) ya. QRIS-nya ada di gambar, makasih 🙏`;
  }
  return itemSummary
    ? `${greeting}, ini rincian pesanan ${itemSummary} + QRIS-nya ya (total ${total}). Kalau sudah bayar boleh kirim buktinya di sini, makasih 🙏`
    : `${greeting}, ini rincian pesanan + QRIS-nya ya (total ${total}). Kalau sudah bayar boleh kirim buktinya di sini, makasih 🙏`;
}

function closeInvoicePreview() {
  state.activeInvoicePreview = null;
  if (els.invoicePreviewImage) els.invoicePreviewImage.removeAttribute("src");
  if (els.invoiceCaptionText) els.invoiceCaptionText.value = "";
  els.invoicePreviewModal?.classList.remove("open");
  els.invoicePreviewModal?.setAttribute("aria-hidden", "true");
}

async function copyInvoiceCaption({ silent = false } = {}) {
  const preview = state.activeInvoicePreview;
  const text = String(
    els.invoiceCaptionText?.value || (preview ? buildOnlineInvoiceCaption(preview.transaction, preview.isReminder) : ""),
  ).trim();
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else if (els.invoiceCaptionText) {
      els.invoiceCaptionText.select();
      document.execCommand("copy");
    }
    if (!silent) toast("Template pesan disalin.");
    return true;
  } catch {
    if (els.invoiceCaptionText) {
      els.invoiceCaptionText.select();
      try {
        document.execCommand("copy");
        if (!silent) toast("Template pesan disalin.");
        return true;
      } catch {
        // ignore
      }
    }
    if (!silent) toast("Gagal menyalin teks, silakan salin manual.", "warning");
    return false;
  }
}

async function openInvoicePreview(draftId) {
  const draft = getOrderDrafts().find((entry) => entry.id === draftId);
  if (!draft) {
    toast("Data order online tidak ditemukan.");
    return;
  }
  const code = draft.orderCode || draft.id;
  const isReminder = Boolean(draft.invoiceSentAt);
  if (els.invoicePreviewTitle) {
    els.invoicePreviewTitle.textContent = `Invoice ${code}`;
  }
  if (els.shareInvoiceLabel) {
    els.shareInvoiceLabel.textContent = "Bagikan Invoice";
  }
  if (els.invoiceCaptionText) {
    els.invoiceCaptionText.value = buildOnlineInvoiceCaption(draft, isReminder);
  }
  if (els.invoicePreviewImage) els.invoicePreviewImage.removeAttribute("src");
  if (els.invoicePreviewStatus) els.invoicePreviewStatus.textContent = "Membuat gambar invoice + QRIS...";
  if (els.shareInvoiceBtn) els.shareInvoiceBtn.disabled = true;
  if (els.downloadInvoiceBtn) els.downloadInvoiceBtn.disabled = true;

  els.invoicePreviewModal?.classList.add("open");
  els.invoicePreviewModal?.setAttribute("aria-hidden", "false");

  try {
    const generated = await generateOnlineInvoiceImage(draft);
    const file = new File([generated.blob], generated.filename, { type: "image/png" });
    const canShareFiles = Boolean(navigator.share && navigator.canShare?.({ files: [file] }));
    state.activeInvoicePreview = {
      draftId: draft.id,
      transaction: draft,
      isReminder,
      ...generated,
      file,
      canShareFiles,
    };
    if (els.invoicePreviewImage) els.invoicePreviewImage.src = generated.dataUrl;
    if (els.shareInvoiceLabel) {
      els.shareInvoiceLabel.textContent = canShareFiles ? "Bagikan Invoice" : "Unduh & Salin Teks";
    }
    if (els.shareInvoiceBtn) els.shareInvoiceBtn.disabled = false;
    if (els.downloadInvoiceBtn) els.downloadInvoiceBtn.disabled = false;
    if (els.invoicePreviewStatus) {
      const sentNote = draft.invoiceSentAt
        ? `Terakhir dibagikan ${new Date(draft.invoiceSentAt).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}. `
        : "";
      const modeNote = canShareFiles
        ? "Ketuk Bagikan Invoice untuk kirim gambar + teks ke IG, WA, atau aplikasi lain."
        : "Ketuk Unduh & Salin Teks untuk simpan gambar + salin teks otomatis, lalu tempel di IG, WA, atau sosmed lain.";
      els.invoicePreviewStatus.textContent = `${sentNote}${modeNote}`;
    }
  } catch (err) {
    console.error("[OnlineInvoice] Gagal membuat invoice:", err);
    if (els.invoicePreviewStatus) els.invoicePreviewStatus.textContent = "Gagal membuat gambar invoice. Coba lagi.";
    toast("Gagal membuat gambar invoice.", "error");
  }
}

async function markOnlineInvoiceSent(draftId, isReminder) {
  const draft = getOrderDrafts().find((entry) => entry.id === draftId);
  if (!draft) return;
  const nowIso = new Date().toISOString();
  const patch = {
    invoiceSentAt: nowIso,
    reminderCount: isReminder ? Number(draft.reminderCount || 0) + 1 : Number(draft.reminderCount || 0),
    updatedAt: nowIso,
  };
  patchLocalOrderDraft(draftId, patch);
  const updated = { ...draft, ...patch };
  await saveOfflineTransaction({
    ...updated,
    localId: updated.id,
    idempotencyKey: updated.id,
    syncStatus: "PENDING_SYNC",
  }).catch(() => null);
  if (navigator.onLine) await syncPendingTransactions({ pull: false }).catch(() => null);
  renderOrders();
}

function downloadOnlineInvoice({ silent = false } = {}) {
  const preview = state.activeInvoicePreview;
  if (!preview?.dataUrl) return false;
  const link = document.createElement("a");
  link.href = preview.dataUrl;
  link.download = preview.filename || "Invoice-KopiMigi.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
  if (!silent) toast("Gambar invoice diunduh.");
  return true;
}

async function shareOnlineInvoice() {
  const preview = state.activeInvoicePreview;
  if (!preview) return;
  const caption = String(
    els.invoiceCaptionText?.value || buildOnlineInvoiceCaption(preview.transaction, preview.isReminder),
  ).trim();
  const code = preview.transaction?.orderCode || preview.transaction?.id || "";
  if (preview.canShareFiles && preview.file) {
    try {
      await navigator.share({
        files: [preview.file],
        title: `Invoice Kopi Migi ${code}`,
        text: caption,
      });
      await markOnlineInvoiceSent(preview.draftId, preview.isReminder);
      closeInvoicePreview();
      toast("Invoice berhasil dibagikan.");
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
      console.warn("[OnlineInvoice] Web Share gagal, pakai fallback:", err);
    }
  }
  downloadOnlineInvoice({ silent: true });
  await copyInvoiceCaption({ silent: true });
  await markOnlineInvoiceSent(preview.draftId, preview.isReminder);
  if (els.invoicePreviewStatus) {
    els.invoicePreviewStatus.textContent = "Gambar invoice sudah diunduh dan template pesan sudah disalin. Tinggal tempel ke IG, WA, atau sosmed tujuan.";
  }
  toast("Gambar invoice diunduh & teks disalin — siap ditempel ke IG, WA, atau sosmed lain.");
}

function hasShiftActionRun(action, date = new Date()) {
  const key = `${dateKey(date)}:${action}`;
  const actions = readJson(storageKeys.shiftActions, {});
  return Boolean(actions[key]);
}

function markReportReady(action, label, textOrBuilder) {
  if (hasShiftActionRun(action)) return;
  const text = typeof textOrBuilder === "function" ? textOrBuilder() : textOrBuilder;
  if (!text?.trim() || !markShiftActionOnce(action)) return;
  state.reportShareText = text;
  if (els.dailyReportShareStatus) els.dailyReportShareStatus.textContent = `${label} siap dikirim`;
  if (els.shareDailyReport) els.shareDailyReport.title = label;
}

async function prepareActiveShiftReport() {
  const shift = currentShiftName();
  const text = shiftReportText(shift, dateKey());
  state.reportShareText = text;
  if (els.dailyReportText) els.dailyReportText.textContent = text;
  if (els.dailyReportShareStatus) els.dailyReportShareStatus.textContent = `Laporan ${shift} siap dikirim`;
  if (els.shareDailyReport) els.shareDailyReport.title = `Laporan ${shift}`;
  setActiveView("analytics");
  try {
    await navigator.clipboard.writeText(text);
    toast(`Laporan ${shift} dicopy.`);
  } catch {
    toast(`Laporan ${shift} siap di tab Analitik.`);
  }
}

async function prepareDailyClosingReport(reportDateValue = dateKey()) {
  if (navigator.onLine) {
    await syncPendingTransactions({ pull: false }).catch(() => null);
    await refreshAnalyticsPeriod({
      month: reportDateValue.slice(0, 7),
      range: "daily",
      render: false,
      silent: true,
    }).catch(() => false);
  }
  const text = dailyReportText(dayTransactions(reportDateValue), reportDateValue);
  state.reportShareText = text;
  if (els.dailyReportText) els.dailyReportText.textContent = text;
  if (els.dailyReportShareStatus) els.dailyReportShareStatus.textContent = "Laporan harian siap dikirim";
  if (els.shareDailyReport) els.shareDailyReport.title = "Laporan harian Shift 1 + Shift 2";
  setActiveView("analytics");
  try {
    await navigator.clipboard.writeText(text);
    toast("Laporan harian Shift 1 + Shift 2 dicopy.");
  } catch {
    toast("Laporan harian Shift 1 + Shift 2 siap di tab Analitik.");
  }
}

function openDailyCashModal(reportDateValue = selectedDailyDate()) {
  if (!isOwner()) return toast("Kas Harian hanya dapat diinput Owner.");
  const saved = getDailyCashReport(reportDateValue);
  els.dailyCashForm.dataset.reportDate = reportDateValue;
  if (els.dailyCashDateLabel) {
    els.dailyCashDateLabel.textContent = new Date(`${reportDateValue}T12:00:00`).toLocaleDateString("id-ID", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }
  els.dailyCashAmount.value = saved?.amount ? saved.amount : "";
  els.dailyCashModal.classList.add("open");
  els.dailyCashModal.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => els.dailyCashAmount.focus());
}

function closeDailyCashModal() {
  els.dailyCashModal.classList.remove("open");
  els.dailyCashModal.setAttribute("aria-hidden", "true");
}

function closeActiveShift() {
  const shift = currentShiftName();
  const reportDateValue = dateKey();
  if (shift === "Shift 2") {
    requireClosingChecklist({
      shift,
      reportDateValue,
      actionLabel: "Konfirmasi & Siapkan Laporan",
      onComplete: () => prepareDailyClosingReport(reportDateValue),
    });
    return;
  }
  if (!isOwner()) {
    toast("Kas Harian diisi saat menutup Shift 2.");
    return;
  }
  requireClosingChecklist({
    shift,
    reportDateValue,
    actionLabel: "Konfirmasi & Siapkan Laporan",
    onComplete: () => prepareActiveShiftReport(),
  });
}

function updateEmployeeHeaderState(now = new Date()) {
  if (!els.activeEmployeeCard) return;
  const active = isLoggedIn() && isCashier() && isShiftOperating(now);
  els.activeEmployeeCard.hidden = false;
  els.activeEmployeeCard.classList.toggle("shift-active", active);
  els.activeEmployeeCard.classList.toggle("owner-mode", isLoggedIn() && isOwner());
  els.activeEmployeeCard.classList.toggle("cashier-online", false);
  els.activeEmployeeCard.classList.toggle("cashier-offline", false);
  if (els.activeEmployeeHeader) {
    if (!isLoggedIn()) {
      els.activeEmployeeHeader.textContent = "-";
    } else {
      els.activeEmployeeHeader.textContent = isCashier() ? (activeEmployeeDisplayName() || activeEmployeeName() || "Kasir") : activeEmployeeName();
    }
  }
  els.activeEmployeeCard.title = isOwner()
    ? "Owner"
    : active
      ? `${currentShiftName()} aktif`
      : "Di luar jam shift";
}

function applyAccessControls() {
  const owner = isLoggedIn() && isOwner();
  document.body.classList.toggle("role-owner", owner);
  document.body.classList.toggle("role-cashier", isLoggedIn() && isCashier());
  document.querySelector('[data-view="cashflow"]')?.classList.toggle("owner-only", !owner);
  document.querySelector("#view-cashflow")?.classList.toggle("owner-only", !owner);
  document.querySelector('[data-view="staff"]')?.classList.toggle("owner-only", !owner);
  document.querySelector('[data-view="marketing"]')?.classList.toggle("owner-only", !owner);
  document.querySelector("#view-marketing")?.classList.toggle("owner-only", !owner);
  document.querySelector("#view-stock .inventory-grid > .settings-panel")?.classList.toggle("owner-only", !owner);
  els.employeeAddForm?.classList.toggle("owner-only", !owner);
  els.employeeList?.classList.toggle("owner-only", !owner);

  // Blok akses ke view-cashflow, view-staff, dan view-marketing jika bukan owner
  if (!owner) {
    if (document.querySelector("#view-cashflow")?.classList.contains("active")) setActiveView("pos");
    if (document.querySelector("#view-staff")?.classList.contains("active")) setActiveView("pos");
    if (document.querySelector("#view-marketing")?.classList.contains("active")) setActiveView("pos");
  }
}

function markShiftActionOnce(action, date = new Date()) {
  const key = `${dateKey(date)}:${action}`;
  const actions = readJson(storageKeys.shiftActions, {});
  if (actions[key]) return false;
  actions[key] = new Date().toISOString();
  writeJson(storageKeys.shiftActions, actions);
  return true;
}

function runShiftScheduleChecks(now = new Date()) {
  const hour = now.getHours();
  const minute = now.getMinutes();
  const minuteOfDay = hour * 60 + minute;

  if (minuteOfDay >= 17 * 60 + 30 && minuteOfDay < 23 * 60) {
    markReportReady("shift-1-wa-report", "Laporan Shift 1", () => shiftReportText("Shift 1", dateKey(now)));
  }

  if (minuteOfDay >= 23 * 60 + 30) {
    markReportReady("daily-wa-report", "Laporan harian", () => dailyReportText(dayTransactions(dateKey(now)), dateKey(now)));
  }

  if (!isLoggedIn() || !isCashier()) return;
  const activeShift = normalizeShift(getAuth()?.shift || autoShiftName(now));

  if (activeShift === "Shift 1" && minuteOfDay >= 16 * 60 + 50 && minuteOfDay < 17 * 60 && markShiftActionOnce("shift-1-warning", now)) {
    toast("Shift 1 hampir selesai. Siapkan tutup shift.");
  }

  if (activeShift === "Shift 1" && minuteOfDay >= 17 * 60 && minuteOfDay < 17 * 60 + 30 && markShiftActionOnce("shift-1-auto-logout", now)) {
    handleShiftAutoLogout();
  }

  if (activeShift === "Shift 2" && minuteOfDay >= 22 * 60 + 50 && minuteOfDay < 23 * 60 && markShiftActionOnce("shift-2-warning", now)) {
    toast("Shift 2 hampir selesai. Siapkan laporan tutup toko.");
  }

  if (
    activeShift === "Shift 2" &&
    minuteOfDay >= 23 * 60 &&
    minuteOfDay < 23 * 60 + 30 &&
    sessionStartedBeforeHour(getAuth(), now, 23) &&
    markShiftActionOnce("shift-2-auto-logout", now)
  ) {
    handleShiftAutoLogout();
  }

}

function hasActiveOrderInProgress() {
  return state.cart.length > 0 || els.orderModal?.classList.contains("open");
}

function handleShiftAutoLogout({ message = "Shift selesai. Silakan login ulang untuk shift berikutnya." } = {}) {
  if (hasActiveOrderInProgress()) {
    state.logoutAfterOrder = true;
    toast("Selesaikan order aktif dulu. Setelah selesai, sesi akan logout otomatis.");
    return;
  }
  logout();
  toast(message);
}

function completeDeferredShiftLogout() {
  if (!state.logoutAfterOrder || hasActiveOrderInProgress()) return;
  state.logoutAfterOrder = false;
  logout();
  toast("Shift selesai. Silakan login ulang dan pilih petugas shift berikutnya.");
}

function updateClock() {
  const now = new Date();
  const todayText = now.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short" });
  const clockText = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  if (els.todayLabel && els.todayLabel.textContent !== todayText) els.todayLabel.textContent = todayText;
  if (els.clockLabel && els.clockLabel.textContent !== clockText) els.clockLabel.textContent = clockText;
  if (getAuth()?.loggedIn && isAuthExpired()) {
    logout({ remote: true });
    toast("Sesi login habis. Silakan masuk lagi.", "error");
    return;
  }
  runShiftScheduleChecks(now);
  if (els.loginShift && !isLoggedIn() && document.activeElement !== els.loginShift) renderLoginShiftOptions();
  const shifted = syncActiveShiftWithClock(now);
  if (els.orderShift && !state.activeDraftId && !els.orderModal?.classList.contains("open")) {
    els.orderShift.value = currentShiftName();
  }
  if (shifted) {
    renderEmployeeControls();
    renderHistory();
    renderOrders();
    renderAnalytics();
    toast(`${currentShiftName(now)} otomatis aktif mengikuti jam.`);
  }
  updateEmployeeHeaderState(now);
}

function getMenuUpdatedAt() {
  return localStorage.getItem(storageKeys.menuUpdatedAt) || null;
}

function writeMenu(menu) {
  writeJson(storageKeys.menu, menu);
  localStorage.setItem(storageKeys.menuUpdatedAt, new Date().toISOString());
}

function getMenu() {
  const saved = readJson(storageKeys.menu, null);
  if (saved?.length) return saved;
  // Jangan tulis timestamp saat pakai defaultMenu — supaya tidak dianggap
  // sebagai menu yang sudah "dikustomisasi" dan aman untuk di-sync ke cloud
  writeJson(storageKeys.menu, defaultMenu);
  return defaultMenu;
}

function getMenuCategories() {
  return [...new Set(getMenu().map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "id-ID"));
}

function normalizeTransactionItems(items = [], expectedSubtotal = 0) {
  if (!Array.isArray(items) || !items.length) return [];
  const target = Number(expectedSubtotal || 0);
  if (!Number.isFinite(target) || target <= 0) return items;
  const total = items.reduce((sum, item) => sum + Number(item?.price || 0) * Number(item?.qty || 0), 0);
  if (total <= target || total % target !== 0) return items;
  const factor = total / target;
  if (!Number.isInteger(factor) || factor < 2) return items;

  if (items.length % factor === 0) {
    const chunkSize = items.length / factor;
    const firstChunk = items.slice(0, chunkSize);
    const chunkTotal = firstChunk.reduce((sum, item) => sum + Number(item?.price || 0) * Number(item?.qty || 0), 0);
    const sameSignature = (a, b) =>
      String(a?.id || a?.menu_id || "") === String(b?.id || b?.menu_id || "") &&
      String(a?.name || "").trim().toLowerCase() === String(b?.name || "").trim().toLowerCase() &&
      Number(a?.price || 0) === Number(b?.price || 0) &&
      Number(a?.qty || 0) === Number(b?.qty || 0);
    let allChunksMatch = chunkTotal === target;
    for (let i = chunkSize; allChunksMatch && i < items.length; i++) {
      if (!sameSignature(items[i], firstChunk[i % chunkSize])) allChunksMatch = false;
    }
    if (allChunksMatch) return firstChunk;
  }

  const grouped = new Map();
  for (const item of items) {
    if (!item) continue;
    const key = [
      String(item.id || item.menu_id || ""),
      String(item.name || "").trim().toLowerCase(),
      String(item.category || "").trim().toLowerCase(),
      Number(item.price || 0),
      String(item.notes || "").trim().toLowerCase(),
    ].join("|");
    const current = grouped.get(key);
    if (current) {
      current.qty = Number(current.qty || 0) + Number(item.qty || 0);
    } else {
      grouped.set(key, { ...item, qty: Number(item.qty || 0) });
    }
  }
  const mergedList = [...grouped.values()];
  if (mergedList.every((item) => item.qty > 0 && item.qty % factor === 0)) {
    const divided = mergedList.map((item) => ({ ...item, qty: item.qty / factor }));
    const dividedTotal = divided.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
    if (dividedTotal === target) return divided;
  }

  return items;
}

function normalizeTransactionEntry(entry) {
  if (!entry || typeof entry !== "object" || !Array.isArray(entry.items)) return entry;
  const expectedSubtotal = Number(entry.subtotal || entry.originalTotal || entry.grandTotal || 0);
  const cleanItems = normalizeTransactionItems(entry.items, expectedSubtotal);
  return cleanItems !== entry.items ? { ...entry, items: cleanItems } : entry;
}

function getHistory() {
  const list = readJson(storageKeys.history, []);
  return Array.isArray(list) ? list.map(normalizeTransactionEntry) : [];
}

function updateAutoBestSellers() {
  const history = getHistory();
  const products = new Map();

  history.forEach((entry) => {
    if (entry.deleted) return;
    if (entry.orderType === "staff_drink") return;
    (entry.items || []).forEach((item) => {
      const currentQty = products.get(item.id) || 0;
      products.set(item.id, currentQty + item.qty);
    });
  });

  const bestsellersIds = [...products.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map((entry) => entry[0]);

  const menu = getMenu();
  let changed = false;

  menu.forEach((item) => {
    const isBestSeller = bestsellersIds.includes(item.id);
    if (Boolean(item.bestSeller) !== isBestSeller) {
      item.bestSeller = isBestSeller;
      changed = true;
    }
  });

  if (changed) {
    writeMenu(menu);
    markSettingsDirty();
  }
}

function patchLocalHistoryTransaction(id, patch) {
  const history = getHistory();
  const index = history.findIndex((entry) => entry.id === id);
  if (index === -1) return;
  history[index] = { ...history[index], ...patch };
  writeJson(storageKeys.history, history.slice(0, 2000));
}

function patchAnalyticsPeriodTransaction(id, patch) {
  if (!Array.isArray(state.analyticsPeriodTransactions)) return;
  state.analyticsPeriodTransactions = state.analyticsPeriodTransactions.map((entry) => (
    entry.id === id ? { ...entry, ...patch } : entry
  ));
}

function getInventory() {
  return readJson(storageKeys.inventory, {});
}

function saveInventory(inventory) {
  writeJson(storageKeys.inventory, inventory);
}

function markInventoryDirty() {
  localStorage.setItem(storageKeys.inventoryDirty, "true");
}

function clearInventoryDirty() {
  localStorage.removeItem(storageKeys.inventoryDirty);
}

function hasDirtyInventory() {
  return localStorage.getItem(storageKeys.inventoryDirty) === "true";
}

function saveLocalInventoryChange(inventory) {
  saveInventory(inventory);
  markInventoryDirty();
}

function applyCloudInventory(inventory) {
  if (hasDirtyInventory()) return false;
  saveInventory(inventory || {});
  return true;
}

function getPurchases() {
  return readJson(storageKeys.purchases, []);
}

function getOrderDrafts() {
  const list = readJson(storageKeys.orderDrafts, []);
  return Array.isArray(list) ? list.map(normalizeTransactionEntry) : [];
}

function dedupeTransactionsById(list = []) {
  const map = new Map();
  (Array.isArray(list) ? list : []).forEach((entry) => {
    if (!entry?.id) return;
    map.set(entry.id, map.has(entry.id) ? { ...map.get(entry.id), ...entry } : entry);
  });
  return [...map.values()].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

function transactionUpdatedMs(transaction = {}) {
  return Math.max(
    ...["updatedAt", "editedAt", "paymentEditedAt", "stockSyncedAt", "kitchenCompletedAt", "createdAt"]
      .map((key) => new Date(transaction[key] || 0).getTime())
      .filter(Number.isFinite),
  );
}

function preferredTransaction(current, incoming) {
  if (!current) return incoming;
  if (!incoming) return current;

  // Pembayaran adalah perubahan satu arah: respons cloud yang masih membawa bill
  // tidak boleh mengembalikan transaksi lokal yang sudah lunas ke Belum Bayar.
  const currentPaid = isPaidTransaction(current);
  const incomingPaid = isPaidTransaction(incoming);
  if (currentPaid !== incomingPaid) return currentPaid ? current : incoming;

  return transactionUpdatedMs(incoming) > transactionUpdatedMs(current) ? incoming : current;
}

function saveOrderDrafts(drafts) {
  writeJson(storageKeys.orderDrafts, dedupeTransactionsById(drafts).slice(0, 200));
}

function patchLocalOrderDraft(id, patch) {
  saveOrderDrafts(getOrderDrafts().map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
}

function openOfflineDb() {
  if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB tidak tersedia."));
  if (offlineDbPromise) return offlineDbPromise;
  offlineDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(offlineDbName, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(offlineStoreName)) {
        const store = db.createObjectStore(offlineStoreName, { keyPath: "localId" });
        store.createIndex("syncStatus", "syncStatus", { unique: false });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return offlineDbPromise;
}

async function offlineStore(mode = "readonly") {
  const db = await openOfflineDb();
  return db.transaction(offlineStoreName, mode).objectStore(offlineStoreName);
}

function idbRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveOfflineTransaction(transaction, patch = {}) {
  const localId = transaction.localId || transaction.id;
  const existing = await idbRequest((await offlineStore("readonly")).get(localId)).catch(() => null);
  const record = {
    ...existing,
    ...transaction,
    ...patch,
    localId,
    idempotencyKey: transaction.idempotencyKey || localId,
    syncStatus: patch.syncStatus || existing?.syncStatus || "PENDING_SYNC",
    printStatus: patch.printStatus || existing?.printStatus || "PRINT_PENDING",
    updatedAt: new Date().toISOString(),
  };
  await idbRequest((await offlineStore("readwrite")).put(record));
  return record;
}

async function updateOfflineTransaction(localId, patch) {
  const existing = await idbRequest((await offlineStore("readonly")).get(localId));
  if (!existing) return null;
  const next = { ...existing, ...patch, updatedAt: new Date().toISOString() };
  await idbRequest((await offlineStore("readwrite")).put(next));
  return next;
}

async function getOfflineTransactions() {
  const store = await offlineStore("readonly");
  return idbRequest(store.getAll()).catch(() => []);
}

async function pendingOfflineTransactions() {
  return (await getOfflineTransactions()).filter((entry) => entry.syncStatus !== "SYNCED");
}

function getRecipes() {
  return readJson(storageKeys.recipes, {});
}

function saveRecipes(recipes) {
  writeJson(storageKeys.recipes, recipes);
}

function normalizeVoucherCode(code = "") {
  return String(code || "")
    .trim()
    .replace(/\s+/g, "-")
    .toUpperCase();
}

function getDiscountVouchers() {
  return readJson(storageKeys.discountVouchers, []);
}

function saveDiscountVouchers(vouchers, { dirty = true } = {}) {
  writeJson(storageKeys.discountVouchers, Array.isArray(vouchers) ? vouchers.slice(0, 100) : []);
  if (dirty) markSettingsDirty();
}

function activeDiscountVouchers() {
  return getDiscountVouchers().filter((voucher) => voucher && voucher.active !== false);
}

function voucherById(id = "") {
  return activeDiscountVouchers().find((voucher) => voucher.id === id) || null;
}

function voucherLabel(voucher) {
  if (!voucher) return "";
  const value = voucher.type === "percent" ? `${Number(voucher.value || 0)}%` : money(Number(voucher.value || 0));
  return `${voucher.code} - ${value}`;
}

function getSettingsPayload() {
  return {
    menu: getMenu(),
    menuUpdatedAt: getMenuUpdatedAt(),
    recipes: getRecipes(),
    discountVouchers: getDiscountVouchers(),
    employeeLeaves: getEmployeeLeaveMap(),
    dailyCashReports: getDailyCashReports(),
    wifiReceipt: getWifiReceiptSettings(),
    employeeRoles: getEmployeeRoles(),
    labelPrinter: getLabelPrinterSettings(),
    employees: getEmployeeRoster(),
    shiftAssignments: getShiftAssignments(),
    attendanceResets: readJson(storageKeys.attendanceResets, []),
    closingChecklist: getClosingChecklistConfig(),
    onlineCustomerPhones: getOnlineCustomerPhones(),
  };
}

function markSettingsDirty() {
  localStorage.setItem(storageKeys.settingsDirty, "true");
}

function clearSettingsDirty() {
  localStorage.removeItem(storageKeys.settingsDirty);
}

function hasDirtySettings() {
  return localStorage.getItem(storageKeys.settingsDirty) === "true";
}

function applyCloudSettings(settings) {
  if (!settings || typeof settings !== "object") return false;
  let changed = false;
  const localUpdatedAt = getMenuUpdatedAt();
  const cloudUpdatedAt = settings.menuUpdatedAt || null;
  const cloudIsNewer = !localUpdatedAt || (cloudUpdatedAt && cloudUpdatedAt > localUpdatedAt);
  if (Array.isArray(settings.menu) && settings.menu.length) {
    // Hanya timpa localStorage jika data cloud lebih baru dari data lokal
    if (cloudIsNewer) {
      writeJson(storageKeys.menu, settings.menu);
      // Catat timestamp cloud agar device lain tidak timpa balik dengan data lebih lama
      if (cloudUpdatedAt) localStorage.setItem(storageKeys.menuUpdatedAt, cloudUpdatedAt);
    }
    changed = true;
  }
  if (settings.recipes && typeof settings.recipes === "object" && !Array.isArray(settings.recipes)) {
    if (cloudIsNewer || !hasDirtySettings()) {
      saveRecipes(settings.recipes);
    }
    changed = true;
  }
  if (Array.isArray(settings.discountVouchers)) {
    saveDiscountVouchers(settings.discountVouchers, { dirty: false });
    changed = true;
  }
  if (settings.employeeLeaves && typeof settings.employeeLeaves === "object" && !Array.isArray(settings.employeeLeaves)) {
    saveEmployeeLeaveMap(settings.employeeLeaves, { dirty: false });
    changed = true;
  }
  if (settings.dailyCashReports && typeof settings.dailyCashReports === "object" && !Array.isArray(settings.dailyCashReports)) {
    writeJson(storageKeys.dailyCashReports, settings.dailyCashReports);
    changed = true;
  }
  if (settings.wifiReceipt && typeof settings.wifiReceipt === "object" && !Array.isArray(settings.wifiReceipt)) {
    writeJson(storageKeys.wifiReceipt, settings.wifiReceipt);
    changed = true;
  }
  if (Array.isArray(settings.employeeRoles)) {
    saveEmployeeRoles(settings.employeeRoles, { dirty: false });
    changed = true;
  }
  if (settings.labelPrinter && typeof settings.labelPrinter === "object" && !Array.isArray(settings.labelPrinter)) {
    writeJson("kasir-migi-label-printer-settings", settings.labelPrinter);
    changed = true;
    if (typeof initPrinterSettings === "function") {
      try { initPrinterSettings(); } catch {}
    }
  }
  if (Array.isArray(settings.employees) && settings.employees.length > 0) {
    applyCloudEmployeeRoster(settings.employees);
    changed = true;
  }
  if (Array.isArray(settings.shiftAssignments)) {
    const merged = mergeShiftAssignments(getShiftAssignments(), settings.shiftAssignments);
    saveShiftAssignments(merged, { dirty: false });
    changed = true;
  }
  if (Array.isArray(settings.attendanceResets)) {
    const localResets = readJson(storageKeys.attendanceResets, []);
    const allResets = [...localResets, ...settings.attendanceResets];
    const seen = new Set();
    const mergedResets = allResets.filter((r) => {
      const key = `${r.date}:${r.employeeId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    writeJson(storageKeys.attendanceResets, mergedResets.slice(-100));
    changed = true;
  }
  if (Array.isArray(settings.closingChecklist)) {
    saveClosingChecklistConfig(settings.closingChecklist, { dirty: false });
    changed = true;
  }
  if (settings.onlineCustomerPhones && typeof settings.onlineCustomerPhones === "object" && !Array.isArray(settings.onlineCustomerPhones)) {
    const localPhones = getOnlineCustomerPhones();
    const mergedPhones = { ...localPhones };
    Object.entries(settings.onlineCustomerPhones).forEach(([key, entry]) => {
      if (!entry || typeof entry !== "object") return;
      const existing = mergedPhones[key];
      const existingAt = Date.parse(existing?.updatedAt || "") || 0;
      const incomingAt = Date.parse(entry.updatedAt || "") || 0;
      if (!existing || incomingAt >= existingAt) mergedPhones[key] = entry;
    });
    writeJson(storageKeys.onlineCustomerPhones, mergedPhones);
    changed = true;
  }
  return changed;
}

function getWifiReceiptSettings() {
  const settings = readJson(storageKeys.wifiReceipt, {});
  return {
    enabled: settings?.enabled === true,
    ssid: String(settings?.ssid || "").trim(),
    password: String(settings?.password || ""),
    security: "WPA",
  };
}

function saveWifiReceiptSettings(settings) {
  writeJson(storageKeys.wifiReceipt, {
    enabled: settings.enabled === true,
    ssid: String(settings.ssid || "").trim(),
    password: String(settings.password || ""),
    security: "WPA",
  });
  markSettingsDirty();
}

function toggleWifiFields() {
  if (!els.wifiReceiptEnabled) return;
  const enabled = els.wifiReceiptEnabled.checked;
  const settings = getWifiReceiptSettings();
  const hasSettings = Boolean(settings.ssid && settings.password);

  if (!enabled) {
    els.wifiDisplayInfo?.classList.add("hidden-field");
    els.wifiFieldsContainer?.classList.add("hidden-field");
  } else {
    if (state.wifiEditing || !hasSettings) {
      els.wifiDisplayInfo?.classList.add("hidden-field");
      els.wifiFieldsContainer?.classList.remove("hidden-field");
    } else {
      els.wifiDisplayInfo?.classList.remove("hidden-field");
      if (els.wifiDisplaySsid) {
        els.wifiDisplaySsid.textContent = settings.ssid || "";
      }
      if (els.wifiDisplayPassword) {
        const masked = "•".repeat(Math.max(4, settings.password ? settings.password.length : 8));
        els.wifiDisplayPassword.textContent = `Password: ${masked}`;
      }
      els.wifiFieldsContainer?.classList.add("hidden-field");
    }
  }
}

function renderWifiReceiptSettings() {
  if (!els.wifiSettingsForm) return;
  const settings = getWifiReceiptSettings();
  els.wifiReceiptEnabled.checked = settings.enabled;
  els.wifiName.value = settings.ssid || "";
  els.wifiPassword.value = settings.password || "";

  // Reset password field to masked type on render
  if (els.wifiPassword) {
    els.wifiPassword.type = "password";
  }
  if (els.toggleWifiPasswordIcon) {
    els.toggleWifiPasswordIcon.className = "ph ph-eye";
  }
  if (els.toggleWifiPassword) {
    els.toggleWifiPassword.setAttribute("aria-label", "Tampilkan password");
  }

  toggleWifiFields();
}

function normalizeClosingChecklistShift(shift) {
  if (shift === "Shift 1" || shift === "Shift 2" || shift === "Semua Shift") return shift;
  return "Shift 2";
}

function normalizeClosingChecklistItems(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const normalized = [];
  list.forEach((entry, index) => {
    const label = String(entry?.label || "").trim().slice(0, 140);
    if (!label) return;
    let id = String(entry?.id || "").trim() || `chk-${Date.now()}-${index}`;
    while (seen.has(id)) id = `${id}-${index}`;
    seen.add(id);
    normalized.push({
      id,
      label,
      shift: normalizeClosingChecklistShift(entry?.shift),
      enabled: entry?.enabled !== false,
    });
  });
  return normalized;
}

function getClosingChecklistConfig() {
  const raw = localStorage.getItem(storageKeys.closingChecklist);
  if (raw === null) {
    return defaultClosingChecklist.map((item) => ({ ...item }));
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return normalizeClosingChecklistItems(parsed);
  } catch {
    // fallback to default if corrupted
  }
  return defaultClosingChecklist.map((item) => ({ ...item }));
}

function saveClosingChecklistConfig(items, { dirty = true } = {}) {
  const normalized = normalizeClosingChecklistItems(items);
  writeJson(storageKeys.closingChecklist, normalized);
  if (dirty) markSettingsDirty();
  return normalized;
}

function getActiveClosingChecklist(shift = currentShiftName()) {
  const targetShift = normalizeShift(shift);
  return getClosingChecklistConfig().filter(
    (item) => item.enabled !== false && (item.shift === "Semua Shift" || item.shift === targetShift),
  );
}

function getClosingChecklistCompletions() {
  const data = readJson(storageKeys.closingChecklistCompletions, {});
  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
}

function getClosingChecklistCompletion(reportDateValue = dateKey(), shift = currentShiftName()) {
  const key = `${reportDateValue}:${normalizeShift(shift)}`;
  return getClosingChecklistCompletions()[key] || null;
}

function saveClosingChecklistCompletion(reportDateValue, shift, record) {
  const completions = getClosingChecklistCompletions();
  const key = `${reportDateValue}:${normalizeShift(shift)}`;
  completions[key] = {
    completedAt: new Date().toISOString(),
    completedBy: activeEmployeeDisplayName() || activeEmployeeName() || (isOwner() ? "Owner" : "Kasir"),
    skippedByOwner: Boolean(record?.skippedByOwner),
    itemIds: Array.isArray(record?.itemIds) ? record.itemIds : [],
    items: Array.isArray(record?.items) ? record.items : [],
  };
  const keys = Object.keys(completions).sort();
  if (keys.length > 60) {
    keys.slice(0, keys.length - 60).forEach((oldKey) => delete completions[oldKey]);
  }
  writeJson(storageKeys.closingChecklistCompletions, completions);
  return completions[key];
}

function isClosingChecklistCompleted(reportDateValue = dateKey(), shift = currentShiftName()) {
  const activeItems = getActiveClosingChecklist(shift);
  if (!activeItems.length) return true;
  const record = getClosingChecklistCompletion(reportDateValue, shift);
  if (!record) return false;
  if (record.skippedByOwner) return true;
  const completedIds = new Set(Array.isArray(record.itemIds) ? record.itemIds : []);
  return activeItems.every((item) => completedIds.has(item.id));
}

function closingChecklistReportLines(reportDateValue = dateKey(), shift = null) {
  const shiftsToCheck = shift ? [normalizeShift(shift)] : ["Shift 2", "Shift 1"];
  const lines = [];
  shiftsToCheck.forEach((s) => {
    const record = getClosingChecklistCompletion(reportDateValue, s);
    if (!record || record.skippedByOwner || !Array.isArray(record.items) || !record.items.length) return;
    lines.push("", `Checklist Closing (${s}):`, ...record.items.map((label) => `✅ ${label}`));
  });
  return lines;
}

function resetClosingChecklistSettingsForm() {
  state.editingClosingChecklistId = null;
  if (els.closingChecklistLabelInput) els.closingChecklistLabelInput.value = "";
  if (els.closingChecklistShiftInput) els.closingChecklistShiftInput.value = "Shift 2";
  if (els.closingChecklistSubmitBtn) els.closingChecklistSubmitBtn.textContent = "Tambah Item";
  els.closingChecklistCancelEditBtn?.classList.add("hidden-field");
}

function renderClosingChecklistSettings() {
  if (!els.closingChecklistSettingsList) return;
  const items = getClosingChecklistConfig();
  if (!items.length) {
    els.closingChecklistSettingsList.innerHTML = `<div class="empty-state">Belum ada item checklist. Tambahkan pengingat di bawah untuk mengaktifkan checklist tutup shift.</div>`;
    return;
  }
  els.closingChecklistSettingsList.innerHTML = items
    .map((item) => {
      const checkedAttr = item.enabled !== false ? "checked" : "";
      const disabledClass = item.enabled === false ? " is-disabled" : "";
      return `
        <div class="closing-checklist-setting-row${disabledClass}" data-checklist-id="${escapeHtml(item.id)}">
          <label class="closing-checklist-setting-toggle" title="Aktifkan / nonaktifkan item">
            <input type="checkbox" data-checklist-action="toggle" data-checklist-id="${escapeHtml(item.id)}" ${checkedAttr} />
            <span class="closing-checklist-setting-text">
              <strong>${escapeHtml(item.label)}</strong>
              <span class="closing-checklist-shift-pill">${escapeHtml(item.shift)}</span>
            </span>
          </label>
          <div class="closing-checklist-setting-actions">
            <button type="button" class="icon-button compact-icon-btn" data-checklist-action="edit" data-checklist-id="${escapeHtml(item.id)}" title="Edit item" aria-label="Edit item">
              <i class="ph ph-pencil-simple" aria-hidden="true"></i>
            </button>
            <button type="button" class="icon-button compact-icon-btn danger-icon-btn" data-checklist-action="delete" data-checklist-id="${escapeHtml(item.id)}" title="Hapus item" aria-label="Hapus item">
              <i class="ph ph-trash" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function updateClosingChecklistModalProgress() {
  if (!els.closingChecklistItems) return;
  const checkboxes = [...els.closingChecklistItems.querySelectorAll('input[type="checkbox"]')];
  const total = checkboxes.length;
  const checked = checkboxes.filter((box) => box.checked).length;
  const pct = total ? Math.round((checked / total) * 100) : 100;

  checkboxes.forEach((box) => {
    box.closest(".closing-checklist-item")?.classList.toggle("is-checked", box.checked);
  });

  if (els.closingChecklistProgressText) {
    els.closingChecklistProgressText.textContent = `${checked} dari ${total} selesai`;
  }
  if (els.closingChecklistProgressPercent) {
    els.closingChecklistProgressPercent.textContent = `${pct}%`;
  }
  if (els.closingChecklistProgressFill) {
    els.closingChecklistProgressFill.style.width = `${pct}%`;
  }
  if (els.confirmClosingChecklistBtn) {
    els.confirmClosingChecklistBtn.disabled = checked < total;
  }
}

function closeClosingChecklistModal() {
  if (!els.closingChecklistModal) return;
  els.closingChecklistModal.classList.remove("open");
  els.closingChecklistModal.setAttribute("aria-hidden", "true");
  state.pendingClosingChecklist = null;
}

function openClosingChecklistModal({ shift, reportDateValue, actionLabel, onComplete }) {
  const activeItems = getActiveClosingChecklist(shift);
  if (!els.closingChecklistModal || !activeItems.length) {
    onComplete?.();
    return;
  }

  state.pendingClosingChecklist = {
    shift: normalizeShift(shift),
    reportDateValue,
    activeItems,
    onComplete,
  };

  if (els.closingChecklistShiftBadge) {
    els.closingChecklistShiftBadge.textContent = `${normalizeShift(shift)} · Wajib Sebelum Laporan`;
  }
  if (els.closingChecklistTitle) {
    els.closingChecklistTitle.textContent = `Checklist Tutup ${normalizeShift(shift)}`;
  }
  if (els.confirmClosingChecklistBtn) {
    els.confirmClosingChecklistBtn.textContent = actionLabel || "Konfirmasi & Lanjutkan";
    els.confirmClosingChecklistBtn.disabled = true;
  }
  if (els.skipClosingChecklistBtn) {
    els.skipClosingChecklistBtn.hidden = !isOwner();
  }
  if (els.closingChecklistItems) {
    els.closingChecklistItems.innerHTML = activeItems
      .map(
        (item) => `
          <label class="closing-checklist-item">
            <input type="checkbox" value="${escapeHtml(item.id)}" />
            <span class="closing-checklist-check-box" aria-hidden="true">
              <i class="ph ph-check" aria-hidden="true"></i>
            </span>
            <span class="closing-checklist-item-label">${escapeHtml(item.label)}</span>
          </label>
        `,
      )
      .join("");
  }

  updateClosingChecklistModalProgress();
  els.closingChecklistModal.classList.add("open");
  els.closingChecklistModal.setAttribute("aria-hidden", "false");
}

function requireClosingChecklist({ shift = currentShiftName(), reportDateValue = dateKey(), actionLabel, onComplete }) {
  const activeItems = getActiveClosingChecklist(shift);
  if (!activeItems.length || isClosingChecklistCompleted(reportDateValue, shift)) {
    onComplete?.();
    return;
  }
  openClosingChecklistModal({ shift, reportDateValue, actionLabel, onComplete });
}

function canPrintWifiReceipt() {
  const settings = getWifiReceiptSettings();
  return Boolean(settings.ssid && settings.password);
}

function syncCheckoutWifiOption({ reset = false } = {}) {
  if (!els.checkoutWifiLine || !els.checkoutWifiReceipt) return;
  const available = canPrintWifiReceipt();
  els.checkoutWifiLine.hidden = !available;
  els.checkoutWifiReceipt.disabled = !available;
  if (reset) els.checkoutWifiReceipt.checked = available && getWifiReceiptSettings().enabled;
}

function getDailyCashReports() {
  const reports = readJson(storageKeys.dailyCashReports, {});
  return reports && typeof reports === "object" && !Array.isArray(reports) ? reports : {};
}

function getDailyCashReport(reportDate = dateKey()) {
  return getDailyCashReports()[reportDate] || null;
}

function saveDailyCashReport(reportDate, amount) {
  const reports = getDailyCashReports();
  reports[reportDate] = {
    amount: Math.max(0, Number(amount || 0)),
    employee: activeEmployeeName(),
    shift: "Shift 2",
    createdAt: new Date().toISOString(),
  };
  writeJson(storageKeys.dailyCashReports, reports);
  markSettingsDirty();
  return reports[reportDate];
}

const recoverySalesJune2026 = [
  {
    date: "2026-06-01",
    total: 150000,
    payments: { QRIS: 138000, Tunai: 12000 },
    items: [
      ["Matcha Latte", 2, 13000],
      ["Butterscotch Creamy Coffee", 1, 17000],
      ["Vietnam Drip", 1, 10000],
      ["Fullwash Kemasan 250gr", 1, 85000],
      ["Classic Kopsus Migi", 1, 12000],
    ],
  },
  {
    date: "2026-06-02",
    total: 57000,
    payments: { QRIS: 30000, Tunai: 27000 },
    items: [
      ["Butterscotch Creamy Coffee", 1, 17000],
      ["Vietnam Drip", 1, 10000],
      ["Matcha Latte", 1, 13000],
      ["Coffee Hazelnut", 1, 17000],
    ],
  },
  {
    date: "2026-06-03",
    total: 360500,
    payments: { Tunai: 204500, QRIS: 156000 },
    items: [
      ["Butterscotch Creamy Coffee", 6, 17000],
      ["Classic Kopsus Migi", 1, 12000],
      ["Iced Americano Classic", 1, 12000],
      ["Arabica Wine 250 gram", 1, 117000],
      ["Vietnam Drip", 2, 10000],
      ["Single Shot Espresso", 1, 8000],
      ["Kopi Tubruk", 1, 8000],
      ["Smooth Red Velvet", 2, 13000],
      ["Matcha Latte", 2, 13000],
      ["mini Muffin", 3, 4000],
      ["Marmer Cake", 2, 5000],
      ["Choco Big Muffin", 1, 7500],
    ],
  },
  {
    date: "2026-06-04",
    total: 301000,
    payments: { Tunai: 145000, QRIS: 156000 },
    items: [
      ["Classic Kopsus Migi", 6, 12000],
      ["Butterscotch Creamy Coffee", 4, 17000],
      ["Signature Mazagran", 1, 20000],
      ["Hot Caffe Latte", 1, 17000],
      ["Iced Americano Classic", 1, 12000],
      ["Arabika Natural Komersil 500gr", 1, 75000],
      ["V60/Japanese", 1, 15000],
      ["Single Shot Espresso", 1, 8000],
      ["Classic Choco Latte", 2, 13000],
      ["Matcha Latte", 1, 13000],
    ],
  },
  {
    date: "2026-06-05",
    total: 235500,
    payments: { Tunai: 152500, QRIS: 83000 },
    items: [
      ["Classic Kopsus Migi", 2, 12000],
      ["Signature Mazagran", 1, 20000],
      ["Salted Creamy Caramel Coffee", 1, 17000],
      ["Coffee Hazelnut", 1, 17000],
      ["Coffee Aren", 1, 15000],
      ["Cleo Kecil", 1, 2500],
      ["Iced Americano Classic", 1, 12000],
      ["Arabica Wine 100 gram", 1, 50000],
      ["Single Shot Espresso", 2, 8000],
      ["Vietnam Drip", 1, 10000],
      ["Strawberry Latte", 1, 13000],
      ["Classic Choco Latte", 1, 13000],
      ["mini Muffin", 4, 4000],
      ["Classic Cookies", 1, 5000],
      ["Marmer Cake", 1, 5000],
    ],
  },
  {
    date: "2026-06-06",
    total: 490500,
    payments: { Tunai: 397500, QRIS: 93000 },
    items: [
      ["Butterscotch Creamy Coffee", 2, 17000],
      ["Coffee Aren", 2, 15000],
      ["Classic Kopsus Migi", 2, 12000],
      ["Signature Mazagran", 1, 20000],
      ["Coffee Hazelnut", 1, 17000],
      ["Cleo Kecil", 5, 2500],
      ["Iced Americano Fullwash", 3, 15000],
      ["Iced Americano Classic", 2, 12000],
      ["Arabika Natural Komersil 500gr", 1, 75000],
      ["Single Shot Espresso", 3, 8000],
      ["V60/Japanese", 2, 15000],
      ["Kopi Tubruk Fermentasion", 2, 10000],
      ["Matcha Latte", 6, 13000],
      ["Strawberry Latte", 2, 13000],
      ["Classic Choco Latte", 1, 13000],
      ["Classic Cookies", 3, 5000],
      ["mini Muffin", 2, 4000],
    ],
  },
  {
    date: "2026-06-07",
    total: 143000,
    payments: { Tunai: 83000, QRIS: 60000 },
    items: [
      ["Matcha Latte", 4, 13000],
      ["Coffee Aren", 3, 15000],
      ["Classic Kopsus Migi", 1, 12000],
      ["Coffee Hazelnut", 1, 17000],
      ["Butterscotch Creamy Coffee", 1, 17000],
    ],
  },
  {
    date: "2026-06-08",
    total: 500500,
    payments: { Tunai: 134000, QRIS: 366500 },
    items: [
      ["Classic Kopsus Migi", 6, 12000],
      ["Signature Mazagran", 4, 20000],
      ["Butterscotch Creamy Coffee", 4, 17000],
      ["Iced Caffe Latte", 2, 17000],
      ["Hot Cappucino", 1, 17000],
      ["Salted Creamy Caramel Coffee", 1, 17000],
      ["Cleo Kecil", 1, 2500],
      ["Iced Americano Classic", 5, 12000],
      ["Single Shot Espresso", 3, 8000],
      ["Vietnam Drip", 2, 10000],
      ["V60/Japanese", 1, 15000],
      ["Matcha Latte", 5, 13000],
      ["Strawberry Latte", 1, 13000],
      ["mini Muffin", 2, 4000],
      ["Marmer Cake", 1, 5000],
    ],
  },
  {
    date: "2026-06-09",
    total: 884000,
    payments: { Tunai: 699000, QRIS: 185000 },
    items: [
      ["Classic Kopsus Migi", 15, 12000],
      ["Butterscotch Creamy Coffee", 8, 17000],
      ["Coffee Hazelnut", 5, 17000],
      ["Coffee Aren", 5, 15000],
      ["Signature Mazagran", 3, 20000],
      ["Salted Creamy Caramel Coffee", 1, 17000],
      ["Iced Americano Fruity", 1, 15000],
      ["Iced Americano Classic", 1, 12000],
      ["V60/Japanese", 2, 15000],
      ["Single Shot Espresso", 2, 8000],
      ["Strawberry Latte", 6, 13000],
      ["Matcha Latte", 4, 13000],
      ["Classic Choco Latte", 3, 13000],
      ["Smooth Red Velvet", 2, 13000],
      ["mini Muffin", 7, 4000],
      ["Marmer Cake", 4, 5000],
      ["Classic Cookies", 3, 5000],
    ],
  },
  {
    date: "2026-06-10",
    total: 655500,
    payments: { Tunai: 446000, QRIS: 197500, GoFood: 12000 },
    items: [
      ["Classic Kopsus Migi", 7, 12000],
      ["Butterscotch Creamy Coffee", 6, 17000],
      ["Salted Creamy Caramel Coffee", 4, 17000],
      ["Signature Mazagran", 3, 20000],
      ["Hot Caffe Latte", 1, 17000],
      ["Iced Cappucino", 1, 17000],
      ["Coffee Aren", 1, 15000],
      ["Cleo Kecil", 5, 2500],
      ["Iced Americano Wine", 1, 15000],
      ["Arabika Fermentasi/Wine 100gr", 1, 50000],
      ["V60/Japanese", 1, 15000],
      ["Single Shot Espresso", 1, 8000],
      ["Smooth Red Velvet", 5, 13000],
      ["Strawberry Latte", 3, 13000],
      ["Classic Choco Latte", 2, 13000],
      ["Sweet Donut", 6, 5000],
      ["mini Muffin", 3, 4000],
      ["Marmer Cake", 2, 5000],
      ["Classic Cookies", 2, 5000],
    ],
  },
  {
    date: "2026-06-11",
    total: 587000,
    payments: { Tunai: 325500, QRIS: 153500, GoFood: 108000 },
    items: [
      ["Classic Kopsus Migi", 16, 12000],
      ["Signature Mazagran", 4, 20000],
      ["Butterscotch Creamy Coffee", 4, 17000],
      ["Hot Kopi Susu", 2, 10000],
      ["Coffee Hazelnut", 1, 17000],
      ["Cleo Kecil", 3, 2500],
      ["Vietnam Drip", 1, 10000],
      ["Single Shot Espresso", 1, 8000],
      ["Classic Choco Latte", 3, 13000],
      ["Strawberry Latte", 3, 13000],
      ["Smooth Red Velvet", 3, 13000],
      ["Milkshake", 1, 10000],
      ["Choco Big Muffin", 7, 7500],
      ["Marmer Cake", 1, 5000],
    ],
  },
  {
    date: "2026-06-12",
    total: 852500,
    payments: { Tunai: 205000, QRIS: 617500, GoFood: 30000 },
    items: [
      ["Classic Kopsus Migi", 12, 12000],
      ["Butterscotch Creamy Coffee", 4, 17000],
      ["Coffee Aren", 3, 15000],
      ["Signature Mazagran", 2, 20000],
      ["Iced Caffe Latte", 2, 17000],
      ["Coffee Hazelnut", 2, 17000],
      ["Hot Caffe Latte", 1, 17000],
      ["Cleo Kecil", 3, 2500],
      ["Iced Americano Classic", 2, 12000],
      ["Iced Americano Wine", 1, 15000],
      ["Arabika Natural Komersil 500gr", 2, 75000],
      ["V60/Japanese", 2, 15000],
      ["Single Shot Espresso", 1, 8000],
      ["Matcha Latte", 5, 13000],
      ["Classic Choco Latte", 4, 13000],
      ["Smooth Red Velvet", 2, 13000],
      ["Strawberry Latte", 1, 13000],
      ["Choco Big Muffin", 8, 7500],
      ["Classic Cookies", 3, 5000],
      ["Marmer Cake", 1, 5000],
    ],
  },
];

function recoveryMenuKey(value = "") {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function recoveryMenuAliases(name = "") {
  const aliases = {
    "kopi susu": "Classic Kopsus Migi",
    "kopi gula aren": "Coffee Aren",
    "creamy butterscotch": "Butterscotch Creamy Coffee",
    "vietnamese drip": "Vietnam Drip",
    "vietnam drip": "Vietnam Drip",
    "fullwash kemasan 250gr": "Fullwash Kemasan 250gr",
    "arabica wine 250 gram": "Arabica Wine 250 gram",
    "arabica wine 100 gram": "Arabica Wine 100 gram",
    "arabika fermentasi wine 100gr": "Arabika Fermentasi/Wine 100gr",
  };
  return aliases[String(name).toLowerCase().replace(/[/-]+/g, " ").replace(/\s+/g, " ").trim()] || name;
}

function recoveryMenuItem(name, qty, price, menuByKey) {
  const alias = recoveryMenuAliases(name);
  const menuItem = menuByKey.get(recoveryMenuKey(alias)) || menuByKey.get(recoveryMenuKey(name));
  if (menuItem) {
    return { ...menuItem, price, qty, recoveryOriginalName: name };
  }
  return {
    id: `recovery-${stableIdFromName(alias)}`,
    name: alias,
    category: "Recovery",
    price,
    qty,
    recoveryUnmatched: true,
    recoveryOriginalName: name,
  };
}

function recoveryTransactionForDay(day, menuByKey) {
  const items = day.items.map(([name, qty, price]) => recoveryMenuItem(name, qty, price, menuByKey));
  const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
  const discountTotal = Math.max(0, subtotal - Number(day.total || 0));
  return {
    id: `RECOVERY-${day.date}`,
    orderCode: `REC-${day.date}`,
    createdAt: `${day.date}T12:00:00.000+07:00`,
    customer: "Recovery Omzet",
    table: `Recovery ${day.date}`,
    shift: "Recovery Harian",
    channel: "Kasir",
    status: "paid",
    employee: "Owner",
    employeeId: "owner",
    dutyRole: "karyawan",
    orderType: "recovery",
    payment: "Recovery",
    paymentBreakdown: day.payments,
    paid: day.total,
    change: 0,
    subtotal,
    originalTotal: subtotal,
    discountTotal,
    discountNote: discountTotal ? "Penyesuaian recovery agar omzet mengikuti catatan harian." : "",
    grandTotal: day.total,
    items,
    recoveryImport: true,
    recoverySource: "Rekap manual 1-12 Juni 2026",
  };
}

let juneRecoveryImportPromise = null;

async function ensureJuneRecoveryImported({ force = false } = {}) {
  if (!navigator.onLine || !isLoggedIn() || !isOwner()) return false;
  if (!force && localStorage.getItem(storageKeys.juneRecoverySynced) === "true") return true;
  if (juneRecoveryImportPromise) return juneRecoveryImportPromise;

  juneRecoveryImportPromise = (async () => {
    const menuByKey = new Map(getMenu().map((item) => [recoveryMenuKey(item.name), item]));
    const existingIds = new Set([...getHistory(), ...getOrderDrafts()].map((entry) => entry.id).filter(Boolean));
    const transactions = recoverySalesJune2026.map((day) => recoveryTransactionForDay(day, menuByKey));
    const toImport = transactions.filter((transaction) => !existingIds.has(transaction.id));

    if (toImport.length) {
      const nextHistory = dedupeTransactionsById([...toImport, ...getHistory()]);
      writeJson(storageKeys.history, nextHistory.slice(0, 2000));
    }

    for (const transaction of transactions) {
      await postSupabaseAction("sync-transaction", { transaction });
    }
    localStorage.setItem(storageKeys.juneRecoverySynced, "true");
    await pullTransactionsFromSupabase({ render: false }).catch(() => null);
    return true;
  })()
    .catch((error) => {
      localStorage.removeItem(storageKeys.juneRecoverySynced);
      throw error;
    })
    .finally(() => {
      juneRecoveryImportPromise = null;
    });

  return juneRecoveryImportPromise;
}

function getCashflowExpenses() {
  return readJson(storageKeys.cashflowExpenses, []);
}

function saveCashflowExpense(expense) {
  const expenses = getCashflowExpenses();
  expenses.unshift(expense);
  writeJson(storageKeys.cashflowExpenses, expenses.slice(0, 2000));
}

function getPendingDeletes() {
  return readJson(storageKeys.pendingDeletes, []);
}

function savePendingDeletes(deletes) {
  writeJson(storageKeys.pendingDeletes, deletes);
}

function clearPendingDelete(type, id) {
  savePendingDeletes(getPendingDeletes().filter((entry) => !(entry.type === type && entry.id === id)));
}

function getDeletedTransactionTombstones() {
  return readJson(storageKeys.deletedTransactions, []);
}

function saveDeletedTransactionTombstones(tombstones) {
  writeJson(storageKeys.deletedTransactions, tombstones.slice(0, 2000));
}

function rememberDeletedTransaction(id, createdAt = new Date().toISOString()) {
  if (!id) return;
  const tombstones = getDeletedTransactionTombstones().filter((entry) => entry.id !== id);
  tombstones.unshift({ id, createdAt: createdAt || new Date().toISOString(), deletedAt: new Date().toISOString() });
  saveDeletedTransactionTombstones(tombstones);
}

function mergeDeletedTransactionTombstones(entries = []) {
  const map = new Map(getDeletedTransactionTombstones().map((entry) => [entry.id, entry]));
  entries.forEach((entry) => {
    const id = entry?.id;
    if (!id) return;
    map.set(id, {
      id,
      createdAt: entry.createdAt || entry.created_at || new Date().toISOString(),
      deletedAt: entry.deletedAt || entry.deleted_at || new Date().toISOString(),
    });
  });
  saveDeletedTransactionTombstones(
    [...map.values()].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
  );
}

function queuePendingDelete(type, id) {
  const deletes = getPendingDeletes();
  if (deletes.some((entry) => entry.type === type && entry.id === id)) return;
  deletes.push({ type, id, createdAt: new Date().toISOString() });
  savePendingDeletes(deletes);
}

function getBoothSessions() {
  return readJson(storageKeys.booth, []);
}

function getLegacyBoothSessions() {
  return readJson(storageKeys.boothLegacy, []);
}

function saveLegacyBoothSessions(sessions) {
  writeJson(storageKeys.boothLegacy, sessions);
  boothSyncChannel?.postMessage({ action: "update_sessions", data: sessions, sender: "cashier", timestamp: Date.now() });
}

async function sendBoothServerAction(action, code, payload = {}) {
  try {
    const response = await fetch("/api/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, code, ...payload }),
    });
    if (!response.ok) return false;
    const result = await response.json();
    return Boolean(result?.success);
  } catch {
    return false;
  }
}

if (boothSyncChannel) {
  boothSyncChannel.onmessage = (event) => {
    const { action, data, sender } = event.data || {};
    if (sender !== "booth") return;

    const sessions = getLegacyBoothSessions();
    if (action === "request_sync") {
      saveLegacyBoothSessions(sessions);
      return;
    }

    if (action === "claim_code") {
      const session = sessions.find((entry) => entry.code === data?.code && entry.status === "unused");
      if (session) {
        session.status = "active";
        saveLegacyBoothSessions(sessions);
        boothSyncChannel.postMessage({ action: "code_claimed_ok", data: { code: data.code }, sender: "cashier" });
      }
      return;
    }

    if (action === "release_code") {
      const session = sessions.find((entry) => entry.code === data?.code && entry.status === "active");
      if (session) {
        session.status = "unused";
        saveLegacyBoothSessions(sessions);
      }
      return;
    }

    if (action === "finish_session") {
      const session = sessions.find((entry) => entry.code === data?.code);
      if (session) {
        session.status = "used";
        saveLegacyBoothSessions(sessions);
      }
    }
  };
}

// type: 'info' (default) | 'success' | 'warning' | 'error'
// error & warning → aria-live="assertive" + durasi 4 detik
// info & success  → aria-live="polite"   + durasi 2.6 detik
function toast(message, type = "info") {
  const isUrgent = type === "error" || type === "warning";
  const el = isUrgent ? (els.toastUrgent || els.toast) : els.toast;
  const other = isUrgent ? els.toast : els.toastUrgent;

  // Tutup toast satunya jika sedang tampil, hindari dua toast sekaligus
  if (other) {
    other.classList.remove("show");
    other.textContent = "";
  }

  el.textContent = message;
  el.className = `toast${isUrgent ? " toast--urgent" : ""}${type !== "info" ? ` toast--${type}` : ""}`;
  el.classList.add("show");

  clearTimeout(toast.timer);
  const duration = isUrgent ? 4000 : 2600;
  toast.timer = setTimeout(() => {
    el.classList.remove("show");
    // Bersihkan teks setelah transisi agar screen reader tidak membacanya ulang
    setTimeout(() => { el.textContent = ""; }, 300);
  }, duration);
}

function setPrinterStatus(status, tone, hint) {
  els.printerStatus.textContent = status;
  els.printerStatus.className = `printer-status ${tone}`;
  els.printerToggle.classList.remove("disconnected", "connecting", "connected");
  els.printerToggle.classList.add(tone);
  els.connectPrinter.textContent = tone === "connected" ? "Ganti Printer" : tone === "connecting" ? "Menghubungkan..." : "Sambungkan Printer";
  els.connectPrinter.disabled = tone === "connecting";
  els.printerHint.textContent = hint;

  // Label printer is optional, but its warning remains visible regardless of
  // the receipt-printer connection.
  if (els.printerBadge) {
    els.printerBadge.classList.toggle("hidden", isLabelPrinterReady());
  }
}

function togglePrinterDropdown(force) {
  const isOpen = force ?? !els.printerDropdown.classList.contains("open");
  els.printerDropdown.classList.toggle("open", isOpen);
  els.printerToggle.classList.toggle("active", isOpen);
  els.printerToggle.setAttribute("aria-expanded", String(isOpen));
}

function setLabelPrinterStatus(status, tone, hint) {
  if (els.labelPrinterStatus) {
    els.labelPrinterStatus.textContent = status;
    els.labelPrinterStatus.className = `printer-status ${tone}`;
  }
  if (els.connectLabelPrinter) {
    els.connectLabelPrinter.textContent = tone === "connected" ? "Ganti Label Printer" : tone === "connecting" ? "Menghubungkan..." : "Sambungkan Label Printer";
    els.connectLabelPrinter.disabled = tone === "connecting";
  }
  if (els.labelPrinterHint) els.labelPrinterHint.textContent = hint;
  // Keep the indicator and checkout notice in sync with the actual GATT state.
  if (els.printerBadge) {
    els.printerBadge.classList.toggle("hidden", isLabelPrinterReady());
  }
  updateLabelPrinterCheckoutWarning();
}

function switchPrinterTab(tab) {
  const isKasir = tab === "kasir";
  els.printerTabKasir?.classList.toggle("active", isKasir);
  els.printerTabKasir?.setAttribute("aria-selected", String(isKasir));
  els.printerTabLabel?.classList.toggle("active", !isKasir);
  els.printerTabLabel?.setAttribute("aria-selected", String(!isKasir));
  if (els.printerPanelKasir) els.printerPanelKasir.hidden = !isKasir;
  if (els.printerPanelLabel) els.printerPanelLabel.hidden = isKasir;
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    toast("Fullscreen belum bisa diaktifkan di browser ini.");
  }
}

function syncFullscreenButton() {
  els.fullscreenToggle?.classList.toggle("active", !!document.fullscreenElement);
}

function normalizeLabelFontScale(value) {
  const size = Number(value ?? 16);
  // Legacy ESC/POS values (0..4) map to useful bitmap pixel sizes.
  if (size >= 0 && size <= 4) return [12, 16, 20, 18, 24][Math.round(size)];
  return Math.max(10, Math.min(32, Math.round(size)));
}

function getLabelFontMetrics(value) {
  const requestedPixelSize = normalizeLabelFontScale(value);
  // Browser CSS pixels and thermal printer dots have different glyph density.
  // Use the same calibrated effective size in preview and bitmap rendering.
  const pixelSize = Math.max(10, Math.round(requestedPixelSize * 1.35));
  const metrics = { fontByte: 0, sizeByte: 0x00, widthMultiplier: 1, heightMultiplier: 1 };
  return {
    ...metrics,
    scale: requestedPixelSize,
    requestedPixelSize,
    pixelSize,
    charWidth: Math.max(6, Math.round(pixelSize * 0.6)),
    charHeight: Math.max(12, Math.round(pixelSize * 1.2))
  };
}

function fitLabelText(text, widthDots, fontScale) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();
  const { charWidth } = getLabelFontMetrics(fontScale);
  const maxChars = Math.max(0, Math.floor(Number(widthDots || 0) / charWidth));
  if (!maxChars || normalized.length <= maxChars) return maxChars ? normalized : "";
  if (maxChars <= 2) return normalized.slice(0, maxChars);
  return `${normalized.slice(0, maxChars - 2).trimEnd()}..`;
}

function getLabelPaperDimensions(settings = {}) {
  const paperSize = settings.paperSize || "40x20mm";
  if (paperSize === "50x30mm") return { width: 400, height: 240 };
  if (paperSize === "30x15mm") return { width: 240, height: 120 };
  if (paperSize === "58mm") return { width: 384, height: 240 };
  return { width: 320, height: 160 };
}

const LABEL_PRINTER_WIDTH_DOTS = 384;

let _labelSyncDebounceTimer = null;
function autoSyncLabelSettings() {
  clearTimeout(_labelSyncDebounceTimer);
  _labelSyncDebounceTimer = setTimeout(async () => {
    if (!navigator.onLine || !isLoggedIn() || !isOwner()) return;
    try {
      await syncSettingsToCloud({ force: true });
    } catch {}
  }, 1500);
}

function getMaxLabelOffsetX(paperWidth) {
  return Math.max(0, LABEL_PRINTER_WIDTH_DOTS - Number(paperWidth || LABEL_PRINTER_WIDTH_DOTS));
}

function syncLabelOffsetLimit(settings = getLabelPrinterSettings()) {
  if (!els.labelStickerOffsetX) return 0;
  const { width } = getLabelPaperDimensions(settings);
  const maxOffset = getMaxLabelOffsetX(width);
  const nextOffset = Math.min(maxOffset, Math.max(0, Number(els.labelStickerOffsetX.value || 0)));
  els.labelStickerOffsetX.max = String(maxOffset);
  els.labelStickerOffsetX.value = String(nextOffset);
  if (els.labelStickerOffsetXVal) els.labelStickerOffsetXVal.textContent = String(nextOffset);
  return nextOffset;
}

function getLabelPrinterSettings() {
  const fallback = {
    printEngine: "bitmap",
    paperSize: "40x20mm",
    feedMethod: "gap",
    pitch: 160,
    lineSpacing: 20,
    labelDelay: 1200,
    labelMargin: 8,
    labelSpaces: 0,
    stickerOffsetX: 64,
    
    drinkNameEnabled: true,
    drinkNameBold: true,
    drinkNameFontSize: 1,
    drinkNameX: 12,
    drinkNameY: 12,
    drinkNameWidth: parseInt(els.labelPreviewDrinkName?.style.width || "200"),
    drinkNameMaxHeight: parseInt(els.labelPreviewDrinkName?.style.height || "48"),

    notesEnabled: true,
    notesBold: false,
    notesFontSize: 1,
    notesX: 12,
    notesY: 48,
    notesWidth: parseInt(els.labelPreviewNotes?.style.width || "280"),
    notesMaxHeight: parseInt(els.labelPreviewNotes?.style.height || "24"),

    orderCodeEnabled: true,
    orderCodeBold: false,
    orderCodeFontSize: 1,
    orderCodeX: 12,
    orderCodeY: 84,
    orderCodeWidth: parseInt(els.labelPreviewOrderCode?.style.width || "120"),
    orderCodeMaxHeight: parseInt(els.labelPreviewOrderCode?.style.height || "24"),

    customerEnabled: true,
    customerBold: false,
    customerFontSize: 1,
    customerX: 12,
    customerY: 110,
    customerWidth: 150,
    customerMaxHeight: parseInt(els.labelPreviewCustomer?.style.height || "24"),

    counterEnabled: true,
    counterBold: false,
    counterFontSize: 1,
    counterX: 240,
    counterY: 84,
    counterWidth: parseInt(els.labelPreviewCounter?.style.width || "80"),
    counterMaxHeight: parseInt(els.labelPreviewCounter?.style.height || "24"),

    customTextEnabled: false,
    customTextBold: true,
    customTextFontSize: 1,
    customTextX: 150,
    customTextY: 12,
    customTextWidth: 100,
    customTextMaxHeight: parseInt(els.labelPreviewCustomText?.style.height || "24"),
    customTextValue: "TEMAN",

    logoEnabled: false,
    logoX: 12,
    logoY: 12,
    logoWidth: 32,
    logoMaxHeight: 32,

    customImageEnabled: false,
    customImageData: "",
    customImageX: 260,
    customImageY: 12,
    customImageWidth: 48,
    customImageMaxHeight: 48,

    barcodeEnabled: false,
    barcodeX: 60,
    barcodeY: 130,
    barcodeWidth: parseInt(els.labelPreviewBarcode?.style.width || "200"),
    barcodeMaxHeight: 20
  };
  const settings = readJson("kasir-migi-label-printer-settings", fallback);
  // Pulihkan konfigurasi stabil sebelum perubahan pitch manual v126.
  // Migrasi hanya sekali agar pengaturan baru pengguna tetap dihormati.
  if (settings && !settings.feedRollback127Applied) {
    settings.feedMethod = "gap";
    settings.feedRollback127Applied = true;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && !settings.labelTransportV128Applied) {
    settings.labelDelay = Math.max(1500, Number(settings.labelDelay || 0));
    settings.labelTransportV128Applied = true;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && settings.customImageEnabled === undefined) {
    Object.assign(settings, {
      customImageEnabled: false,
      customImageData: "",
      customImageX: 260,
      customImageY: 12,
      customImageWidth: 48,
      customImageMaxHeight: 48,
    });
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && (settings.serviceTypeY === undefined || settings.serviceTypeY >= 110)) {
    settings.serviceTypeX = 214;
    settings.serviceTypeY = 88;
    settings.serviceTypeWidth = 64;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (["40x30mm", "40x40mm", "custom"].includes(settings.paperSize)) {
    settings.paperSize = "40x20mm";
    settings.pitch = 160;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && settings.stickerOffsetX === 8) {
    settings.stickerOffsetX = 64;
  }
  if (settings && !settings.fontScaleV2) {
    ["drinkName", "notes", "orderCode", "customer", "counter", "customText"].forEach((key) => {
      settings[`${key}FontSize`] = normalizeLabelFontScale(settings[`${key}FontSize`]);
    });
    settings.fontScaleV2 = true;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && !settings.migrated4x2) {
    if (settings.paperSize === "40x20mm") {
      settings.drinkNameY = 8;
      settings.drinkNameMaxHeight = 48;
      settings.notesY = 40;
      settings.notesMaxHeight = 24;
      settings.orderCodeY = 64;
      settings.orderCodeMaxHeight = 24;
      settings.counterY = 64;
      settings.counterMaxHeight = 24;
      settings.customerY = 88;
      settings.customerMaxHeight = 24;
      settings.barcodeY = 112;
      settings.barcodeMaxHeight = 20;
    }
    settings.migrated4x2 = true;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && settings.paperSize === "40x20mm" && !settings.exactLayoutPresetV1) {
    Object.assign(settings, {
      drinkNameEnabled: true,
      drinkNameBold: true,
      drinkNameFontSize: 16,
      drinkNameX: 10,
      drinkNameY: 8,
      drinkNameWidth: 210,
      drinkNameMaxHeight: 44,
      customTextEnabled: true,
      customTextBold: true,
      customTextFontSize: 12,
      customTextValue: "©2026",
      customTextX: 252,
      customTextY: 8,
      customTextWidth: 68,
      customTextMaxHeight: 24,
      counterEnabled: true,
      counterBold: false,
      counterFontSize: 12,
      counterX: 272,
      counterY: 76,
      counterWidth: 48,
      counterMaxHeight: 24,
      customerEnabled: true,
      customerBold: true,
      customerFontSize: 14,
      customerX: 8,
      customerY: 106,
      customerWidth: 150,
      customerMaxHeight: 24,
      notesEnabled: true,
      notesBold: false,
      notesFontSize: 14,
      notesX: 8,
      notesY: 134,
      notesWidth: 160,
      notesMaxHeight: 24,
      orderCodeEnabled: true,
      orderCodeBold: false,
      orderCodeFontSize: 14,
      orderCodeX: 170,
      orderCodeY: 134,
      orderCodeWidth: 80,
      orderCodeMaxHeight: 24,
      barcodeEnabled: true,
      barcodeX: 250,
      barcodeY: 108,
      barcodeWidth: 70,
      barcodeMaxHeight: 24,
      serviceTypeEnabled: false,
      logoEnabled: false,
      exactLayoutPresetV1: true,
    });
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && !settings.labelStabilizedV164) {
    settings.paperSize = "40x20mm";
    settings.feedMethod = "gap";
    settings.pitch = 160;
    settings.stickerOffsetX = 64;
    settings.labelDelay = Math.max(1200, Number(settings.labelDelay || 1200));
    settings.labelStabilizedV164 = true;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  if (settings && !settings.labelRestoredV166) {
    if (settings.paperSize === "40x20mm") settings.stickerOffsetX = 64;
    settings.feedMethod = "gap";
    settings.pitch = 160;
    settings.labelDelay = 700;
    settings.labelRestoredV166 = true;
    writeJson("kasir-migi-label-printer-settings", settings);
  }
  return settings;
}

const LABEL_LAYOUT_KEYS = ["Logo", "CustomImage", "DrinkName", "Notes", "OrderCode", "Customer", "ServiceType", "Counter", "CustomText", "Barcode"];

function scaleLabelLayoutForPaperChange(previousSettings, nextPaperSize) {
  const previousPaper = getLabelPaperDimensions(previousSettings);
  const nextPaper = getLabelPaperDimensions({ paperSize: nextPaperSize });
  const scaleX = (previousPaper.width > 0 && nextPaper.width > 0) ? nextPaper.width / previousPaper.width : 1;
  const scaleY = (previousPaper.height > 0 && nextPaper.height > 0) ? nextPaper.height / previousPaper.height : 1;

  LABEL_LAYOUT_KEYS.forEach((key) => {
    const element = els[`labelPreview${key}`];
    if (!element) return;
    const currentX = parseInt(element.getAttribute("data-drag-x") || element.style.left || "0") || 0;
    const currentY = parseInt(element.getAttribute("data-drag-y") || element.style.top || "0") || 0;
    const currentWidth = parseInt(element.style.width || "80") || 80;
    const currentHeight = parseInt(element.style.height || "24") || 24;
    const nextWidth = Math.max(30, Math.min(nextPaper.width, Math.round(currentWidth * scaleX)));
    const nextHeight = Math.max(15, Math.min(nextPaper.height, Math.round(currentHeight * scaleY)));
    const nextX = Math.max(0, Math.min(nextPaper.width - nextWidth, Math.round(currentX * scaleX)));
    const nextY = Math.max(0, Math.min(nextPaper.height - nextHeight, Math.round(currentY * scaleY)));

    element.style.left = `${nextX}px`;
    element.style.top = `${nextY}px`;
    element.style.width = `${nextWidth}px`;
    element.style.height = `${nextHeight}px`;
    element.style.maxWidth = `${nextWidth}px`;
    element.style.maxHeight = `${nextHeight}px`;
    element.setAttribute("data-drag-x", String(nextX));
    element.setAttribute("data-drag-y", String(nextY));
  });

  if (els.labelStickerOffsetX) {
    const previousMax = getMaxLabelOffsetX(previousPaper.width);
    const nextMax = getMaxLabelOffsetX(nextPaper.width);
    const currentOffset = Math.max(0, Number(els.labelStickerOffsetX.value || 0));
    const alignmentRatio = previousMax > 0 ? currentOffset / previousMax : 1;
    els.labelStickerOffsetX.value = String(Math.round(nextMax * alignmentRatio));
  }
}

function saveLabelPrinterSettingsFromUI() {
  try {
    const orderCard = els.labelSettingsModal?.querySelector(".order-card");
    if (orderCard && orderCard.scrollTop !== 0) {
      orderCard.scrollTop = 0;
    }

    const previousSettings = getLabelPrinterSettings();
    const paperSize = els.labelPrinterPaperSize?.value || "40x20mm";
    if (previousSettings.paperSize !== paperSize) {
      scaleLabelLayoutForPaperChange(previousSettings, paperSize);
    }

    const presetPitch = getLabelPaperDimensions({ paperSize }).height;
    const pitch = previousSettings.paperSize !== paperSize
      ? presetPitch
      : Math.max(1, Number(els.labelPrinterPitch?.value || previousSettings.pitch || presetPitch));
    if (els.labelPrinterPitch) els.labelPrinterPitch.value = pitch;

    const settings = {
      ...previousSettings,
      printEngine: els.labelPrinterPrintEngine?.value || "bitmap",
      paperSize,
      feedMethod: els.labelPrinterFeedMethod?.value || "gap",
      pitch,
      lineSpacing: Number(els.labelPrinterLineSpacing?.value || 20),
      labelDelay: Number(els.labelPrinterDelay?.value || 300),
      labelMargin: Number(els.labelPrinterMargin?.value || 8),
      labelSpaces: Number(els.labelPrinterSpaces?.value || 0),
      stickerOffsetX: syncLabelOffsetLimit({ paperSize }),
      fontScaleV2: true,

      drinkNameEnabled: els.labelDrinkNameEnabled?.checked !== false,
      drinkNameBold: els.labelDrinkNameBold?.checked !== false,
      drinkNameFontSize: Number(els.labelDrinkNameFontSize?.value ?? 1),
      drinkNameX: parseInt(els.labelPreviewDrinkName?.getAttribute("data-drag-x") || els.labelPreviewDrinkName?.style.left || "12"),
      drinkNameY: parseInt(els.labelPreviewDrinkName?.getAttribute("data-drag-y") || els.labelPreviewDrinkName?.style.top || "12"),
      drinkNameWidth: parseInt(els.labelPreviewDrinkName?.style.width || "200"),
      drinkNameMaxHeight: parseInt(els.labelPreviewDrinkName?.style.height || "48"),

      notesEnabled: els.labelNotesEnabled?.checked !== false,
      notesBold: els.labelNotesBold?.checked === true,
      notesFontSize: Number(els.labelNotesFontSize?.value ?? 1),
      notesX: parseInt(els.labelPreviewNotes?.getAttribute("data-drag-x") || els.labelPreviewNotes?.style.left || "12"),
      notesY: parseInt(els.labelPreviewNotes?.getAttribute("data-drag-y") || els.labelPreviewNotes?.style.top || "48"),
      notesWidth: parseInt(els.labelPreviewNotes?.style.width || "280"),
      notesMaxHeight: parseInt(els.labelPreviewNotes?.style.height || "24"),

      orderCodeEnabled: els.labelOrderCodeEnabled?.checked !== false,
      orderCodeBold: els.labelOrderCodeBold?.checked === true,
      orderCodeFontSize: Number(els.labelOrderCodeFontSize?.value ?? 1),
      orderCodeX: parseInt(els.labelPreviewOrderCode?.getAttribute("data-drag-x") || els.labelPreviewOrderCode?.style.left || "12"),
      orderCodeY: parseInt(els.labelPreviewOrderCode?.getAttribute("data-drag-y") || els.labelPreviewOrderCode?.style.top || "84"),
      orderCodeWidth: parseInt(els.labelPreviewOrderCode?.style.width || "120"),
      orderCodeMaxHeight: parseInt(els.labelPreviewOrderCode?.style.height || "24"),

      customerEnabled: els.labelCustomerEnabled?.checked !== false,
      customerBold: els.labelCustomerBold?.checked === true,
      customerFontSize: Number(els.labelCustomerFontSize?.value ?? 1),
      customerX: parseInt(els.labelPreviewCustomer?.getAttribute("data-drag-x") || els.labelPreviewCustomer?.style.left || "12"),
      customerY: parseInt(els.labelPreviewCustomer?.getAttribute("data-drag-y") || els.labelPreviewCustomer?.style.top || "110"),
      customerWidth: parseInt(els.labelPreviewCustomer?.style.width || "150"),
      customerMaxHeight: parseInt(els.labelPreviewCustomer?.style.height || "24"),

      serviceTypeEnabled: els.labelServiceTypeEnabled?.checked !== false,
      serviceTypeFontSize: Number(els.labelServiceTypeFontSize?.value ?? 16),
      serviceTypeX: parseInt(els.labelPreviewServiceType?.getAttribute("data-drag-x") || els.labelPreviewServiceType?.style.left || "214"),
      serviceTypeY: parseInt(els.labelPreviewServiceType?.getAttribute("data-drag-y") || els.labelPreviewServiceType?.style.top || "88"),
      serviceTypeWidth: parseInt(els.labelPreviewServiceType?.style.width || "64"),
      serviceTypeMaxHeight: parseInt(els.labelPreviewServiceType?.style.height || "24"),

      counterEnabled: els.labelCounterEnabled?.checked !== false,
      counterBold: els.labelCounterBold?.checked === true,
      counterFontSize: Number(els.labelCounterFontSize?.value ?? 1),
      counterX: parseInt(els.labelPreviewCounter?.getAttribute("data-drag-x") || els.labelPreviewCounter?.style.left || "240"),
      counterY: parseInt(els.labelPreviewCounter?.getAttribute("data-drag-y") || els.labelPreviewCounter?.style.top || "84"),
      counterWidth: parseInt(els.labelPreviewCounter?.style.width || "80"),
      counterMaxHeight: parseInt(els.labelPreviewCounter?.style.height || "24"),

      customTextEnabled: els.labelCustomTextEnabled?.checked === true,
      customTextBold: els.labelCustomTextBold?.checked !== false,
      customTextFontSize: Number(els.labelCustomTextFontSize?.value ?? 1),
      customTextX: parseInt(els.labelPreviewCustomText?.getAttribute("data-drag-x") || els.labelPreviewCustomText?.style.left || "150"),
      customTextY: parseInt(els.labelPreviewCustomText?.getAttribute("data-drag-y") || els.labelPreviewCustomText?.style.top || "12"),
      customTextWidth: parseInt(els.labelPreviewCustomText?.style.width || "100"),
      customTextMaxHeight: parseInt(els.labelPreviewCustomText?.style.height || "24"),
      customTextValue: els.labelCustomTextValue?.value || "TEMAN",

      logoEnabled: els.labelLogoEnabled?.checked === true,
      logoX: parseInt(els.labelPreviewLogo?.getAttribute("data-drag-x") || els.labelPreviewLogo?.style.left || "12"),
      logoY: parseInt(els.labelPreviewLogo?.getAttribute("data-drag-y") || els.labelPreviewLogo?.style.top || "12"),
      logoWidth: parseInt(els.labelPreviewLogo?.style.width || "32"),
      logoMaxHeight: parseInt(els.labelPreviewLogo?.style.height || "32"),

      customImageEnabled: els.labelCustomImageEnabled?.checked === true && Boolean(previousSettings.customImageData),
      customImageX: parseInt(els.labelPreviewCustomImage?.getAttribute("data-drag-x") || els.labelPreviewCustomImage?.style.left || "260"),
      customImageY: parseInt(els.labelPreviewCustomImage?.getAttribute("data-drag-y") || els.labelPreviewCustomImage?.style.top || "12"),
      customImageWidth: parseInt(els.labelPreviewCustomImage?.style.width || "48"),
      customImageMaxHeight: parseInt(els.labelPreviewCustomImage?.style.height || "48"),

      barcodeEnabled: els.labelBarcodeEnabled?.checked === true,
      barcodeX: parseInt(els.labelPreviewBarcode?.getAttribute("data-drag-x") || els.labelPreviewBarcode?.style.left || "60"),
      barcodeY: parseInt(els.labelPreviewBarcode?.getAttribute("data-drag-y") || els.labelPreviewBarcode?.style.top || "130"),
      barcodeWidth: parseInt(els.labelPreviewBarcode?.style.width || "160"),
      barcodeMaxHeight: (() => {
        const renderedHeight = parseInt(els.labelPreviewBarcode?.style.height || "44");
        return Math.max(1, renderedHeight > 24 ? renderedHeight - 24 : renderedHeight);
      })()
    };
    writeJson("kasir-migi-label-printer-settings", settings);
    markSettingsDirty();
    toggleLabelPrinterManualSettingsVisibility();
    updateLabelPreview();
    renderLabelSettingsSummary();
    autoSyncLabelSettings();

    if (orderCard && orderCard.scrollTop !== 0) {
      orderCard.scrollTop = 0;
    }
  } catch (error) {
    console.error("Gagal memperbarui pengaturan label:", error);
  }
}

function persistLabelLayoutSnapshot() {
  const settings = getLabelPrinterSettings();
  LABEL_LAYOUT_KEYS.forEach((key) => {
    const element = els[`labelPreview${key}`];
    if (!element) return;
    const keyLower = key.charAt(0).toLowerCase() + key.slice(1);
    settings[`${keyLower}X`] = parseInt(element.style.left || element.getAttribute("data-drag-x") || "0");
    settings[`${keyLower}Y`] = parseInt(element.style.top || element.getAttribute("data-drag-y") || "0");
    settings[`${keyLower}Width`] = parseInt(element.style.width || "80");
    const renderedHeight = parseInt(element.style.height || "24");
    settings[`${keyLower}MaxHeight`] = key === "Barcode" ? Math.max(1, renderedHeight - 24) : renderedHeight;
  });
  writeJson("kasir-migi-label-printer-settings", settings);
}

// Preserve the latest visible layout even if the page is refreshed while a
// drag gesture is still active and the normal mouseup handler has not fired.
window.addEventListener("pagehide", persistLabelLayoutSnapshot);

async function prepareLabelCustomImage(file) {
  if (!file || !file.type.startsWith("image/")) throw new Error("Pilih file gambar PNG, JPG, atau WebP.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 5 MB.");

  const objectUrl = URL.createObjectURL(file);
  try {
    const source = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("File gambar tidak dapat dibaca."));
      image.src = objectUrl;
    });
    const maxDimension = 256;
    const scale = Math.min(1, maxDimension / Math.max(source.naturalWidth, source.naturalHeight));
    const width = Math.max(1, Math.round(source.naturalWidth * scale));
    const height = Math.max(1, Math.round(source.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);

    // Simpan persis seperti hasil thermal: monokrom dan berukuran kecil.
    const pixels = ctx.getImageData(0, 0, width, height);
    for (let index = 0; index < pixels.data.length; index += 4) {
      const luminance = 0.299 * pixels.data[index] + 0.587 * pixels.data[index + 1] + 0.114 * pixels.data[index + 2];
      const value = luminance < 190 ? 0 : 255;
      pixels.data[index] = value;
      pixels.data[index + 1] = value;
      pixels.data[index + 2] = value;
      pixels.data[index + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    return { dataUrl: canvas.toDataURL("image/png"), width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function handleLabelCustomImageUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (els.labelCustomImageHint) els.labelCustomImageHint.textContent = "Memproses gambar...";
    const processed = await prepareLabelCustomImage(file);
    const paper = getLabelPaperDimensions(getLabelPrinterSettings());
    const displayWidth = Math.max(24, Math.min(80, Math.round(processed.width * Math.min(1, 64 / processed.width))));
    const displayHeight = Math.max(15, Math.min(paper.height, Math.round(displayWidth * processed.height / processed.width)));
    const settings = getLabelPrinterSettings();
    Object.assign(settings, {
      customImageData: processed.dataUrl,
      customImageEnabled: true,
      customImageWidth: displayWidth,
      customImageMaxHeight: displayHeight,
    });
    writeJson("kasir-migi-label-printer-settings", settings);
    markSettingsDirty();
    if (els.labelCustomImageEnabled) els.labelCustomImageEnabled.checked = true;
    if (els.labelPreviewCustomImage) {
      els.labelPreviewCustomImage.style.width = `${displayWidth}px`;
      els.labelPreviewCustomImage.style.height = `${displayHeight}px`;
      els.labelPreviewCustomImage.style.maxHeight = `${displayHeight}px`;
    }
    updateLabelPreview();
    renderLabelSettingsSummary();
    if (els.labelCustomImageHint) els.labelCustomImageHint.textContent = `${file.name} siap · tarik gambarnya di preview untuk mengatur posisi dan ukuran.`;
    toast("Gambar dekorasi ditambahkan ke label.");
  } catch (error) {
    if (els.labelCustomImageHint) els.labelCustomImageHint.textContent = error.message;
    toast(error.message);
  } finally {
    event.target.value = "";
  }
}

function removeLabelCustomImage() {
  const settings = getLabelPrinterSettings();
  settings.customImageData = "";
  settings.customImageEnabled = false;
  writeJson("kasir-migi-label-printer-settings", settings);
  markSettingsDirty();
  if (els.labelCustomImageEnabled) els.labelCustomImageEnabled.checked = false;
  if (els.labelCustomImageHint) {
    els.labelCustomImageHint.textContent = "PNG/JPG/WebP maks. 5 MB. Gambar otomatis diperkecil dan dicetak hitam-putih.";
  }
  [els.labelPreviewCustomImage, document.getElementById("labelReadOnlyPreviewCustomImage")].forEach((element) => {
    const image = element?.querySelector("img");
    if (image) image.removeAttribute("src");
  });
  updateLabelPreview();
  renderLabelSettingsSummary();
  toast("Gambar dekorasi dihapus.");
}

function toggleLabelPrinterManualSettingsVisibility() {
  if (!els.labelPrinterFeedMethod || !els.labelPrinterManualSettings) return;
  const isManual = els.labelPrinterFeedMethod.value === "manual";
  els.labelPrinterManualSettings.style.display = isManual ? "block" : "none";
}

function renderLabelSettingsSummary() {
  const container = document.getElementById("labelSettingsSummaryContainer");
  if (!container) return;
  const settings = getLabelPrinterSettings();
  const elements = [
    { key: "CustomImage", label: "Gambar Dekorasi", isGraphic: true },
    { key: "DrinkName", label: "Nama Produk" },
    { key: "Notes", label: "Catatan Varian" },
    { key: "OrderCode", label: "Nomor Pesanan" },
    { key: "Customer", label: "Nama Pengunjung" },
    { key: "Counter", label: "Nomor Item" },
    { key: "CustomText", label: "Teks Kustom", textVal: settings.customTextValue }
  ];
  
  let html = '<div style="font-weight: 600; color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">Konfigurasi Aktif saat ini:</div>';
  let activeCount = 0;
  
  elements.forEach(({ key, label, textVal, isGraphic }) => {
    const keyLower = key.charAt(0).toLowerCase() + key.slice(1);
    const enabled = settings[`${keyLower}Enabled`] !== false;
    if (enabled) {
      activeCount++;
      const size = isGraphic
        ? `${settings.customImageWidth || 48}×${settings.customImageMaxHeight || 48}`
        : (settings[`${keyLower}FontSize`] !== undefined ? settings[`${keyLower}FontSize`] : 13);
      const bold = settings[`${keyLower}Bold`] === true ? " · B" : "";
      const extra = (key === "CustomText" && textVal) ? ` ("${textVal}")` : "";
      html += `
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed var(--border); padding: 4px 0;">
          <span style="font-weight: 500;">${label}${extra}</span>
          <span style="color: var(--muted); font-family: monospace; font-size: 11.5px;">Ukuran ${size}${bold}</span>
        </div>
      `;
    }
  });
  
  if (activeCount === 0) {
    html += '<div style="color: var(--muted); font-style: italic;">Tidak ada elemen aktif</div>';
  }
  
  container.innerHTML = html;
}

function updateLabelPreview() {
  if (!els.labelPreviewSticker) return;

  const labelSettings = getLabelPrinterSettings();

  const previewSettings = {
    ...labelSettings,
    paperSize: els.labelPrinterPaperSize?.value || labelSettings.paperSize
  };
  const { width: stickerWidth, height: stickerHeight } = getLabelPaperDimensions(previewSettings);
  const stickerOffsetX = syncLabelOffsetLimit(previewSettings);

  [els.labelPreviewPaper, document.getElementById("labelReadOnlyPreviewPaper")].forEach(p => {
    if (p) {
      p.style.width = `${Math.max(LABEL_PRINTER_WIDTH_DOTS, stickerWidth)}px`;
      p.style.height = `${stickerHeight}px`;
    }
  });

  [els.labelPreviewSticker, document.getElementById("labelReadOnlyPreviewSticker")].forEach(s => {
    if (s) {
      s.style.width = `${stickerWidth}px`;
      s.style.height = `${stickerHeight}px`;
    }
  });

  els.labelPreviewSticker.style.left = `${stickerOffsetX}px`;
  els.labelPreviewSticker.style.top = "0px";
  const readOnlySticker = document.getElementById("labelReadOnlyPreviewSticker");
  if (readOnlySticker) {
    readOnlySticker.style.left = `${stickerOffsetX}px`;
    readOnlySticker.style.top = "0px";
  }
  const previewCaption = document.getElementById("labelPreviewCaption");
  if (previewCaption) {
    const paperLabels = { "50x30mm": "50 × 30 mm", "40x20mm": "40 × 20 mm", "30x15mm": "30 × 15 mm", "58mm": "58 mm" };
    previewCaption.textContent = `Abu-abu = area printer 58 mm, putih = stiker ${paperLabels[previewSettings.paperSize] || "40 × 20 mm"}.`;
  }

  const elements = [
    { key: "Logo", label: "Logo", defaultText: "", isImage: true },
    { key: "CustomImage", label: "Gambar Dekorasi", defaultText: "", isImage: true, imageData: labelSettings.customImageData },
    { key: "DrinkName", label: "Nama Produk", defaultText: "Kopi Susu Migi" },
    { key: "Notes", label: "Catatan Varian", defaultText: "Ice * Less Sugar" },
    { key: "OrderCode", label: "Nomor Pesanan", defaultText: "#SB-001" },
    { key: "Customer", label: "Nama Pengunjung", defaultText: "Teman Migi" },
    { key: "ServiceType", label: "Metode Pesanan", defaultText: "DI" },
    { key: "Counter", label: "Nomor Item", defaultText: "[1/1]" },
    { key: "CustomText", label: "Teks Kustom", defaultText: "TEMAN", isFreeText: true },
    { key: "Barcode", label: "Barcode", defaultText: "12345678", isBarcode: true }
  ];

  const segments = [];

  elements.forEach(({ key, label, defaultText, isFreeText, isBarcode, isImage, imageData }) => {
    const previewEl = els[`labelPreview${key}`];
    const readOnlyEl = document.getElementById(`labelReadOnlyPreview${key}`);
    const enabledInput = els[`label${key}Enabled`];
    const boldInput = els[`label${key}Bold`];
    const fontSizeInput = els[`label${key}FontSize`];
    const fontSizeVal = document.getElementById(`label${key}FontSizeVal`);
    const widthHidden = document.getElementById(`label${key}Width`);
    const customTextVal = els.labelCustomTextValue;

    if (!previewEl) return;

    const enabledBySetting = enabledInput ? enabledInput.checked : (labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}Enabled`] !== false);
    const enabled = key === "CustomImage" ? enabledBySetting && Boolean(labelSettings.customImageData) : enabledBySetting;
    
    const fontSizeInputVal = fontSizeInput ? Number(fontSizeInput.value) : Number(labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}FontSize`] ?? 16);
    const fontSize = fontSizeInput
      ? normalizeLabelFontScale(fontSizeInputVal)
      : normalizeLabelFontScale(labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}FontSize`]);
    const bold = boldInput
      ? boldInput.checked
      : (key === "DrinkName" || key === "CustomText"
          ? labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}Bold`] !== false
          : labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}Bold`] === true);

    if (fontSizeVal && fontSizeInput) {
      fontSizeVal.textContent = String(fontSize);
    }

    const defaultWidths = { Logo: 32, CustomImage: 48, DrinkName: 200, Notes: 280, OrderCode: 120, Customer: 150, ServiceType: 120, Counter: 80, CustomText: 100, Barcode: 160 };
    const defaultHeights = { Logo: 32, CustomImage: 48, DrinkName: 48, Notes: 24, OrderCode: 24, Customer: 24, ServiceType: 24, Counter: 24, CustomText: 24, Barcode: 20 };
    
    let width = Number(labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}Width`] || defaultWidths[key]);
    if (widthHidden) widthHidden.value = width;

    let height = Number(labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}MaxHeight`] || defaultHeights[key]);

    let x = parseInt(previewEl.getAttribute("data-drag-x") || String(labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}X`] || (key === "Barcode" ? 60 : 12)));
    let y = parseInt(previewEl.getAttribute("data-drag-y") || String(labelSettings[`${key.charAt(0).toLowerCase() + key.slice(1)}Y`] || (key === "Barcode" ? 130 : 12)));

    previewEl.setAttribute("data-drag-x", x);
    previewEl.setAttribute("data-drag-y", y);

    let text = defaultText;
    if (isBarcode) {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yyyy = String(now.getFullYear());
      text = `${dd}${mm}${yyyy}`;
    } else if (isFreeText && customTextVal) {
      text = customTextVal.value || defaultText;
    } else if (key === "ServiceType") {
      text = defaultText;
    } else if (isFreeText) {
      text = labelSettings.customTextValue || defaultText;
    }

    if (enabled) {
      let charHeight = 24;
      if (isBarcode) {
        charHeight = height + 24; // barcode height + HRI text
      } else {
        charHeight = getLabelFontMetrics(fontSize).charHeight;
      }

      segments.push({
        key,
        x,
        y,
        width,
        height,
        charHeight,
        fontSize,
        bold,
        text,
        isBarcode,
        isImage,
        imageData,
        previewEl,
        readOnlyEl,
        posVal: null
      });
    } else {
      [previewEl, readOnlyEl].forEach(el => {
        if (el) el.style.display = "none";
      });
    }
  });

  // Bitmap printing supports true absolute coordinates. Do not push elements
  // into simulated ESC/POS rows; this lets text align exactly with a barcode.
  segments.forEach((segment) => {
    segment.printedY = segment.y;
  });

  segments.forEach((segment) => {
    const { key, x, printedY, width, height, fontSize, bold, text, isBarcode, isImage, imageData, previewEl, readOnlyEl, posVal } = segment;

    let actualLineHeight = 24;
    let actualFontSize = 13;
    if (isImage) {
      [previewEl, readOnlyEl].forEach((el) => {
        if (!el) return;
        const image = el.querySelector("img");
        if (image && imageData && image.getAttribute("src") !== imageData) image.src = imageData;
        el.style.display = "block";
        el.style.left = `${x}px`;
        el.style.top = `${printedY}px`;
        el.style.width = `${width}px`;
        el.style.height = `${height}px`;
      });
      return;
    }
    if (isBarcode) {
      actualLineHeight = height + 24;
    } else {
      const metrics = getLabelFontMetrics(fontSize);
      actualLineHeight = metrics.charHeight;
      // Font A ESC/POS kira-kira 12 dot lebar x 24 dot tinggi.
      // Courier New 20px mendekati lebar karakter tersebut pada preview.
      actualFontSize = metrics.pixelSize;
      actualLineHeight = metrics.charHeight;
    }

    const lineClamp = Math.max(1, Math.floor(height / (isBarcode ? height : actualLineHeight)));

    [previewEl, readOnlyEl].forEach((el) => {
      if (!el) return;
      el.style.display = isBarcode ? "flex" : "block";
      el.style.left = `${x}px`;
      el.style.top = `${printedY}px`;
      el.style.width = `${width}px`;

      if (isBarcode) {
        el.style.height = `${height + 24}px`;
        const spanEl = el.querySelector("span");
        if (spanEl) spanEl.textContent = text;
        return;
      }

      el.style.fontSize = `${actualFontSize}px`;
      el.style.lineHeight = `${actualLineHeight}px`;
      el.style.fontFamily = "Geist, Arial, sans-serif";
      el.style.letterSpacing = getLabelFontMetrics(fontSize).widthMultiplier === 2 ? "12px" : "normal";
      el.style.fontWeight = bold ? "bold" : "normal";
      el.style.maxWidth = `${width}px`;

      el.style.display = "-webkit-box";
      el.style.webkitBoxOrient = "vertical";
      el.style.overflow = "hidden";
      el.style.webkitLineClamp = String(lineClamp);
      el.style.height = `${height}px`;
      el.style.maxHeight = `${height}px`;

      let textNode = Array.from(el.childNodes).find(n => n.nodeType === Node.TEXT_NODE);
      if (!textNode) {
        textNode = document.createTextNode(text);
        el.insertBefore(textNode, el.firstChild);
      } else {
        textNode.textContent = text;
      }
    });
  });

  const collisionWarning = document.getElementById("labelLayoutCollisionWarning");
  if (collisionWarning) {
    const collisions = [];
    for (let leftIndex = 0; leftIndex < segments.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < segments.length; rightIndex += 1) {
        const left = segments[leftIndex];
        const right = segments[rightIndex];
        const leftHeight = left.isBarcode ? left.height + 24 : left.height;
        const rightHeight = right.isBarcode ? right.height + 24 : right.height;
        const overlapWidth = Math.min(left.x + left.width, right.x + right.width) - Math.max(left.x, right.x);
        const overlapHeight = Math.min(left.y + leftHeight, right.y + rightHeight) - Math.max(left.y, right.y);
        if (overlapWidth > 4 && overlapHeight > 4) collisions.push(`${left.key}–${right.key}`);
      }
    }
    const clipped = segments
      .filter((segment) => {
        const boxHeight = segment.isBarcode ? segment.height + 24 : segment.height;
        return segment.x < 0 || segment.y < 0 ||
          segment.x + segment.width > stickerWidth ||
          segment.y + boxHeight > stickerHeight;
      })
      .map((segment) => segment.key);
    if (clipped.length) {
      collisions.push(`keluar batas: ${clipped.slice(0, 2).join(", ")}`);
    }
    collisionWarning.style.display = collisions.length ? "block" : "none";
    collisionWarning.textContent = collisions.length
      ? `⚠ Ada elemen bertumpuk: ${collisions.slice(0, 3).join(", ")}${collisions.length > 3 ? ` +${collisions.length - 3}` : ""}`
      : "";
  }

  [els.labelPreviewPaper, document.getElementById("labelReadOnlyPreviewPaper")].forEach((paper) => {
    if (!paper) return;
    const stageWrap = paper.parentElement;
    const currentPaperWidth = parseInt(paper.style.width || "384") || 384;
    const currentPaperHeight = parseInt(paper.style.height || "160") || 160;

    const cardEl = paper.closest(".order-card") || paper.closest(".settings-panel");
    const cardWidth = cardEl?.clientWidth || (window.innerWidth ? Math.min(window.innerWidth - 48, 560) : 560);
    const availableWidth = Math.max(280, cardWidth - 48);

    if (availableWidth < currentPaperWidth) {
      const scale = Math.max(0.65, availableWidth / currentPaperWidth);
      paper.style.transform = `scale(${scale})`;
      paper.style.transformOrigin = "center center";
      paper.style.margin = "0";
      if (stageWrap) {
        stageWrap.style.minHeight = `${Math.ceil(currentPaperHeight * scale)}px`;
        stageWrap.style.height = `${Math.ceil(currentPaperHeight * scale)}px`;
      }
    } else {
      paper.style.transform = "none";
      paper.style.margin = "0";
      if (stageWrap) {
        stageWrap.style.minHeight = `${currentPaperHeight}px`;
        stageWrap.style.height = `${currentPaperHeight}px`;
      }
    }
  });
}

function initDraggableRows() {
  const items = [
    { el: els.labelPreviewLogo, key: "Logo" },
    { el: els.labelPreviewCustomImage, key: "CustomImage" },
    { el: els.labelPreviewDrinkName, key: "DrinkName" },
    { el: els.labelPreviewNotes, key: "Notes" },
    { el: els.labelPreviewOrderCode, key: "OrderCode" },
    { el: els.labelPreviewCustomer, key: "Customer" },
    { el: els.labelPreviewServiceType, key: "ServiceType" },
    { el: els.labelPreviewCounter, key: "Counter" },
    { el: els.labelPreviewCustomText, key: "CustomText" },
    { el: els.labelPreviewBarcode, key: "Barcode" }
  ];

  items.forEach(({ el, key }) => {
    if (!el) return;
    if (el.dataset.dragInitialized === "true") return;
    el.dataset.dragInitialized = "true";

    if (!el.querySelector(".label-width-handle")) {
      const widthHandleElement = document.createElement("button");
      widthHandleElement.type = "button";
      widthHandleElement.className = "label-width-handle";
      widthHandleElement.title = "Ubah lebar";
      widthHandleElement.setAttribute("aria-label", `Ubah lebar ${key}`);
      el.appendChild(widthHandleElement);
    }
    if (!el.querySelector(".label-height-handle")) {
      const heightHandleElement = document.createElement("button");
      heightHandleElement.type = "button";
      heightHandleElement.className = "label-height-handle";
      heightHandleElement.title = "Ubah tinggi";
      heightHandleElement.setAttribute("aria-label", `Ubah tinggi ${key}`);
      el.appendChild(heightHandleElement);
    }

    let isDragging = false;
    let isWidthResizing = false;
    let isHeightResizing = false;
    let startX = 0;
    let startY = 0;
    let originalLeft = 0;
    let originalTop = 0;
    let originalWidth = 0;
    let originalHeight = 0;

    const widthHandle = el.querySelector(".label-width-handle");
    const heightHandle = el.querySelector(".label-height-handle");

    const attachGlobalDragListeners = () => {
      window.addEventListener("mousemove", onGlobalMove);
      window.addEventListener("touchmove", onGlobalMove, { passive: false });
      window.addEventListener("mouseup", onGlobalEnd);
      window.addEventListener("touchend", onGlobalEnd);
      window.addEventListener("touchcancel", onGlobalEnd);
    };

    const detachGlobalDragListeners = () => {
      window.removeEventListener("mousemove", onGlobalMove);
      window.removeEventListener("touchmove", onGlobalMove);
      window.removeEventListener("mouseup", onGlobalEnd);
      window.removeEventListener("touchend", onGlobalEnd);
      window.removeEventListener("touchcancel", onGlobalEnd);
    };

    if (widthHandle) {
      const onWidthResizeStart = (e) => {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
        isWidthResizing = true;

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        startX = clientX;
        originalWidth = el.offsetWidth;
        el.style.borderColor = "#2563eb";
        attachGlobalDragListeners();
      };
      widthHandle.addEventListener("mousedown", onWidthResizeStart);
      widthHandle.addEventListener("touchstart", onWidthResizeStart, { passive: false });
    }

    if (heightHandle) {
      const onHeightResizeStart = (e) => {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
        isHeightResizing = true;

        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        startY = clientY;
        originalHeight = el.offsetHeight;
        el.style.borderColor = "#2563eb";
        attachGlobalDragListeners();
      };
      heightHandle.addEventListener("mousedown", onHeightResizeStart);
      heightHandle.addEventListener("touchstart", onHeightResizeStart, { passive: false });
    }

    const onDragStart = (e) => {
      if (isWidthResizing || isHeightResizing) return;
      isDragging = true;
      el.classList.add("is-dragging");
      
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      
      startX = clientX;
      startY = clientY;
      originalLeft = parseInt(el.getAttribute("data-drag-x") || el.style.left || "12");
      originalTop = parseInt(el.getAttribute("data-drag-y") || el.style.top || "12");
      
      if (e.cancelable) e.preventDefault();
      attachGlobalDragListeners();
    };

    el.addEventListener("mousedown", onDragStart);
    el.addEventListener("touchstart", onDragStart, { passive: false });

    const onGlobalMove = (e) => {
      if (!isWidthResizing && !isHeightResizing && !isDragging) return;
      if (e.cancelable) e.preventDefault();

      const stickerEl = els.labelPreviewSticker;
      const containerWidth = stickerEl ? parseInt(stickerEl.style.width || "320") : 320;
      const containerHeight = stickerEl ? parseInt(stickerEl.style.height || "160") : 160;
      const stickerRect = stickerEl?.getBoundingClientRect();
      const scaleX = stickerRect?.width ? stickerRect.width / containerWidth : 1;
      const scaleY = stickerRect?.height ? stickerRect.height / containerHeight : 1;

      if (isWidthResizing) {
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const dx = (clientX - startX) / Math.max(0.01, scaleX);
        let newWidth = originalWidth + dx;
        const maxAvailableWidth = containerWidth - parseInt(el.style.left || "0");
        newWidth = Math.max(30, Math.min(maxAvailableWidth, newWidth));
        
        el.style.width = `${newWidth}px`;
        el.style.maxWidth = `${newWidth}px`;

        const widthVal = document.getElementById(`label${key}Width`);
        if (widthVal) widthVal.value = newWidth;
        
      } else if (isHeightResizing) {
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const dy = (clientY - startY) / Math.max(0.01, scaleY);
        let newHeight = originalHeight + dy;
        const maxAvailableHeight = containerHeight - parseInt(el.style.top || "0");
        newHeight = Math.max(15, Math.min(maxAvailableHeight, newHeight));
        
        el.style.height = `${newHeight}px`;
        el.style.maxHeight = `${newHeight}px`;

      } else if (isDragging) {
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        const dx = (clientX - startX) / Math.max(0.01, scaleX);
        const dy = (clientY - startY) / Math.max(0.01, scaleY);
        
        let newLeft = originalLeft + dx;
        let newTop = originalTop + dy;
        
        const elWidth = el.offsetWidth;
        const elHeight = el.offsetHeight;
        
        newLeft = Math.max(0, Math.min(containerWidth - elWidth, newLeft));
        newTop = Math.max(0, Math.min(containerHeight - elHeight, newTop));
        
        el.style.left = `${newLeft}px`;
        el.style.top = `${newTop}px`;
      }
    };

    const onGlobalEnd = () => {
      detachGlobalDragListeners();
      if (isWidthResizing) {
        isWidthResizing = false;
        el.style.borderColor = "";
        saveLabelPrinterSettingsFromUI();
      } else if (isHeightResizing) {
        isHeightResizing = false;
        el.style.borderColor = "";
        saveLabelPrinterSettingsFromUI();
      } else if (isDragging) {
        isDragging = false;
        el.classList.remove("is-dragging");
        el.style.borderColor = "";
        el.style.backgroundColor = "";
        
        // Persist final dragged positions and snap to printer lines
        const finalLeft = parseInt(el.style.left || "0");
        const finalTop = parseInt(el.style.top || "0");
        el.setAttribute("data-drag-x", finalLeft);
        el.setAttribute("data-drag-y", finalTop);
        
        saveLabelPrinterSettingsFromUI();
      }
    };
  });
}

function initPrinterSettings() {
  const printerSize = localStorage.getItem("kasir-migi-printer-paper-size") || "58mm";
  if (els.printerPaperSize) els.printerPaperSize.value = printerSize;
  const printerCashDrawerMode = localStorage.getItem("kasir-migi-printer-cash-drawer") || "cash";
  if (els.printerCashDrawerMode) els.printerCashDrawerMode.value = printerCashDrawerMode;

  const labelSettings = getLabelPrinterSettings();
  if (els.labelPrinterPrintEngine) els.labelPrinterPrintEngine.value = labelSettings.printEngine || "bitmap";
  if (els.labelPrinterPaperSize) {
    els.labelPrinterPaperSize.value = labelSettings.paperSize;
  }
  if (els.labelPrinterFeedMethod) els.labelPrinterFeedMethod.value = labelSettings.feedMethod;
  if (els.labelPrinterPitch) els.labelPrinterPitch.value = labelSettings.pitch;
  if (els.labelPrinterLineSpacing) els.labelPrinterLineSpacing.value = labelSettings.lineSpacing;
  if (els.labelPrinterDelay) els.labelPrinterDelay.value = labelSettings.labelDelay;
  if (els.labelPrinterMargin) els.labelPrinterMargin.value = labelSettings.labelMargin !== undefined ? labelSettings.labelMargin : 8;
  if (els.labelPrinterSpaces) els.labelPrinterSpaces.value = labelSettings.labelSpaces !== undefined ? labelSettings.labelSpaces : 0;

  if (els.labelStickerOffsetX) {
    // Set max dulu; browser memotong value yang melebihi max lama.
    els.labelStickerOffsetX.max = String(getMaxLabelOffsetX(getLabelPaperDimensions(labelSettings).width));
    els.labelStickerOffsetX.value = labelSettings.stickerOffsetX !== undefined ? labelSettings.stickerOffsetX : 64;
  }
  syncLabelOffsetLimit(labelSettings);

  const elements = ["Logo", "CustomImage", "DrinkName", "Notes", "OrderCode", "Customer", "ServiceType", "Counter", "CustomText", "Barcode"];
  elements.forEach((key) => {
    const keyLower = key.charAt(0).toLowerCase() + key.slice(1);
    const enabledInput = els[`label${key}Enabled`];
    const boldInput = els[`label${key}Bold`];
    const fontSizeInput = els[`label${key}FontSize`];
    const widthInput = document.getElementById(`label${key}Width`);
    const previewEl = els[`labelPreview${key}`];

    if (enabledInput) enabledInput.checked = labelSettings[`${keyLower}Enabled`] !== false;
    if (boldInput) {
      boldInput.checked = (key === "DrinkName" || key === "CustomText")
        ? labelSettings[`${keyLower}Bold`] !== false
        : labelSettings[`${keyLower}Bold`] === true;
    }
    if (fontSizeInput) fontSizeInput.value = normalizeLabelFontScale(labelSettings[`${keyLower}FontSize`]);
    if (widthInput) widthInput.value = labelSettings[`${keyLower}Width`] !== undefined ? labelSettings[`${keyLower}Width`] : (key === "Barcode" ? 200 : 150);

    if (previewEl) {
      const savedHeight = labelSettings[`${keyLower}MaxHeight`] !== undefined
        ? labelSettings[`${keyLower}MaxHeight`]
        : (key === "Logo" ? 32 : (key === "CustomImage" ? 48 : (key === "DrinkName" ? 48 : (key === "Barcode" ? 20 : 24))));
      const renderedHeight = key === "Barcode" ? Number(savedHeight) + 24 : Number(savedHeight);
      const savedX = labelSettings[`${keyLower}X`] !== undefined ? labelSettings[`${keyLower}X`] : (key === "CustomImage" ? 260 : (key === "ServiceType" ? 214 : (key === "Barcode" ? 60 : 12)));
      const savedY = labelSettings[`${keyLower}Y`] !== undefined ? labelSettings[`${keyLower}Y`] : (key === "ServiceType" ? 88 : (key === "Barcode" ? 130 : 12));
      previewEl.style.left = `${savedX}px`;
      previewEl.style.top = `${savedY}px`;
      previewEl.setAttribute("data-drag-x", String(savedX));
      previewEl.setAttribute("data-drag-y", String(savedY));
      previewEl.style.width = `${labelSettings[`${keyLower}Width`] !== undefined ? labelSettings[`${keyLower}Width`] : (key === "CustomImage" ? 48 : (key === "Barcode" ? 200 : 150))}px`;
      previewEl.style.height = `${renderedHeight}px`;
      previewEl.style.maxHeight = `${renderedHeight}px`;
      if (key === "DrinkName" && els.labelDrinkNameHeight) {
        els.labelDrinkNameHeight.value = String(renderedHeight);
        if (els.labelDrinkNameHeightVal) els.labelDrinkNameHeightVal.textContent = String(renderedHeight);
      }
    }
  });

  if (els.labelCustomTextValue) els.labelCustomTextValue.value = labelSettings.customTextValue || "TEMAN";

  toggleLabelPrinterManualSettingsVisibility();
  updateLabelPreview();
  renderLabelSettingsSummary();
  initDraggableRows();
}

async function connectPrinter() {
  if (!navigator.bluetooth) {
    toast("Web Bluetooth belum didukung. Coba Chrome atau Brave desktop.", "error");
    setPrinterStatus("Tidak didukung", "disconnected", "Browser ini belum mendukung Web Bluetooth.");
    return;
  }

  setPrinterStatus("Menghubungkan", "connecting", "Pilih printer thermal ESC/POS dari dialog Bluetooth.");
  try {
    state.printerDevice = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: bleServiceUuids,
    });

    state.printerDevice.addEventListener("gattserverdisconnected", () => {
      state.printerCharacteristic = null;
      setPrinterStatus("Terputus", "disconnected", "Printer terputus. Sambungkan ulang sebelum cetak.");
      toast("Printer Bluetooth terputus.");
    });

    const server = await state.printerDevice.gatt.connect();
    const matchedServices = [];
    for (const uuid of bleServiceUuids) {
      try {
        const svc = await server.getPrimaryService(uuid);
        if (svc) matchedServices.push(svc);
      } catch {}
    }
    if (!matchedServices.length) {
      const services = await server.getPrimaryServices().catch(() => []);
      matchedServices.push(...services);
    }
    if (!matchedServices.length) throw new Error("Service printer tidak ditemukan.");

    const characteristicCandidates = [];
    for (const service of matchedServices) {
      for (const uuid of bleCharacteristicUuids) {
        try {
          const candidate = await service.getCharacteristic(uuid);
          if (
            (candidate.properties.write || candidate.properties.writeWithoutResponse) &&
            !characteristicCandidates.some((entry) => entry.uuid === candidate.uuid)
          ) {
            characteristicCandidates.push(candidate);
          }
        } catch {}
      }
      const serviceCharacteristics = await service.getCharacteristics().catch(() => []);
      serviceCharacteristics.forEach((candidate) => {
        if (
          (candidate.properties.write || candidate.properties.writeWithoutResponse) &&
          !characteristicCandidates.some((entry) => entry.uuid === candidate.uuid)
        ) {
          characteristicCandidates.push(candidate);
        }
      });
    }
    // Prioritaskan ACK (write-with-response) agar struk panjang & bitmap logo tidak kehilangan paket.
    const characteristic = characteristicCandidates.find((entry) => entry.properties.write)
      || characteristicCandidates.find((entry) => entry.properties.writeWithoutResponse)
      || null;
    if (!characteristic) throw new Error("Characteristic printer tidak ditemukan.");

    state.printerCharacteristic = characteristic;
    const transportMode = characteristic.properties.write ? "ACK aman" : "tanpa ACK";
    setPrinterStatus("Tersambung", "connected", `${state.printerDevice.name || "Printer ESC/POS"} siap cetak struk · ${transportMode}.`);
    toast(`Printer termal tersambung (${transportMode}).`);
  } catch (error) {
    console.error("Printer connection error:", error);
    state.printerCharacteristic = null;
    const msg = String(error?.message || error || "");
    const isCancel = msg.toLowerCase().includes("cancel") || msg.toLowerCase().includes("dibatalkan");
    setPrinterStatus(
      "Terputus",
      "disconnected",
      isCancel ? "Koneksi dibatalkan. Coba sambungkan lagi." : `Koneksi gagal: ${msg}`,
    );
    if (!isCancel) {
      toast(`Koneksi printer gagal: ${msg}. Pastikan printer BLE & tidak terhubung ke HP lain.`, "error");
    }
  }
}

async function connectLabelPrinter() {
  if (!navigator.bluetooth) {
    toast("Web Bluetooth belum didukung. Coba Chrome atau Brave desktop.");
    setLabelPrinterStatus("Tidak didukung", "disconnected", "Browser ini belum mendukung Web Bluetooth.");
    return;
  }

  setLabelPrinterStatus("Menghubungkan", "connecting", "Pilih printer label ESC/POS dari dialog Bluetooth.");
  try {
    state.labelPrinterDevice = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: bleServiceUuids,
    });

    state.labelPrinterDevice.addEventListener("gattserverdisconnected", () => {
      // Tandai printer terputus agar isLabelPrinterReady() mengembalikan false,
      // tapi JANGAN null-kan characteristic di sini — job yang sedang berjalan
      // dalam antrian perlu mendeteksi ini sendiri (lewat gatt.connected) agar
      // tidak mendapat null-ref di tengah pengiriman byte.
      // characteristic di-null setelah job aktif selesai (lewat catch di performCupLabelPrint).
      setLabelPrinterStatus("Terputus", "disconnected", "Label printer terputus. Sambungkan ulang.");
      toast("Label printer Bluetooth terputus.");
    });

    const server = await state.labelPrinterDevice.gatt.connect();
    let service = null;
    for (const uuid of bleServiceUuids) {
      try { service = await server.getPrimaryService(uuid); break; } catch {}
    }
    if (!service) {
      const services = await server.getPrimaryServices();
      service = services[0];
    }
    if (!service) throw new Error("Service label printer tidak ditemukan.");

    const characteristicCandidates = [];
    for (const uuid of bleCharacteristicUuids) {
      try {
        const candidate = await service.getCharacteristic(uuid);
        if (candidate.properties.write || candidate.properties.writeWithoutResponse) {
          characteristicCandidates.push(candidate);
        }
      } catch {}
    }
    const serviceCharacteristics = await service.getCharacteristics().catch(() => []);
    serviceCharacteristics.forEach((candidate) => {
      if (
        (candidate.properties.write || candidate.properties.writeWithoutResponse) &&
        !characteristicCandidates.some((entry) => entry.uuid === candidate.uuid)
      ) {
        characteristicCandidates.push(candidate);
      }
    });
    // ACK/write-with-response jauh lebih aman untuk bitmap besar. Jangan
    // memilih characteristic pertama bila service menyediakan jalur ACK lain.
    const characteristic = characteristicCandidates.find((entry) => entry.properties.write)
      || characteristicCandidates.find((entry) => entry.properties.writeWithoutResponse)
      || null;
    if (!characteristic) {
      throw new Error("Characteristic label printer tidak ditemukan.");
    }

    state.labelPrinterCharacteristic = characteristic;
    // Kirim ESC @ melalui antrian agar tidak memotong job label yang sedang
    // berjalan. Jika antrian kosong, task ini langsung dieksekusi.
    await enqueueLabelPrint(async () => {
      if (!state.labelPrinterCharacteristic) return;
      await writePrinterChunks(
        new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x00]),
        state.labelPrinterCharacteristic,
        12,
        true,
      );
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
    const transportMode = characteristic.properties.write ? "ACK aman" : "tanpa ACK · mode ekstra aman";
    setLabelPrinterStatus(
      "Tersambung",
      "connected",
      `${state.labelPrinterDevice.name || "Label Printer"} siap · ${transportMode}.`,
    );
    toast(`Label printer tersambung (${transportMode}).`);
  } catch (error) {
    console.error("Label printer connection error:", error);
    state.labelPrinterCharacteristic = null;
    const msg = String(error?.message || error || "");
    const isCancel = msg.toLowerCase().includes("cancel") || msg.toLowerCase().includes("dibatalkan");
    setLabelPrinterStatus(
      "Terputus",
      "disconnected",
      isCancel ? "Koneksi dibatalkan. Coba sambungkan lagi." : `Koneksi gagal: ${msg}`,
    );
    if (!isCancel) {
      toast(`Koneksi label printer gagal: ${msg}. Pastikan printer BLE & tidak terhubung ke HP lain.`, "error");
    }
  }
}

async function testLogoPrint() {
  if (!state.printerCharacteristic) {
    toast("Sambungkan printer dulu untuk test logo.");
    togglePrinterDropdown(true);
    return;
  }

  try {
    els.testLogoPrint.disabled = true;
    els.testLogoPrint.textContent = "Mengirim...";
    const encoder = new TextEncoder();
    const bytes = new Uint8Array([
      0x1b, 0x40,
      ...(await escPosLogoBytes()),
      ...encoder.encode("Test logo Kopi Migi\n\n"),
      0x1b, 0x64, 0x03,
      0x1d, 0x56, 0x42, 0x00,
    ]);
    await writeReceiptPrinterChunks(bytes);
    toast("Test logo dikirim ke printer.");
  } catch (error) {
    toast(`Test logo gagal: ${error.message}`);
  } finally {
    els.testLogoPrint.disabled = false;
    els.testLogoPrint.textContent = "Test Logo";
  }
}

async function openCashDrawer() {
  if (!state.printerCharacteristic) {
    toast("Sambungkan printer kasir dulu untuk membuka laci.");
    togglePrinterDropdown(true);
    return false;
  }

  try {
    if (els.openCashDrawerBtn) {
      els.openCashDrawerBtn.disabled = true;
      els.openCashDrawerBtn.classList.add("is-opening");
    }
    const bytes = new Uint8Array([
      0x1b, 0x40,
      ...escPosCashDrawerBytes(),
    ]);
    await writeReceiptPrinterChunks(bytes);
    toast("Sinyal buka laci kasir (RJ11) dikirim.");
    return true;
  } catch (error) {
    toast(`Gagal membuka laci: ${error.message}`);
    return false;
  } finally {
    if (els.openCashDrawerBtn) {
      els.openCashDrawerBtn.disabled = false;
      els.openCashDrawerBtn.classList.remove("is-opening");
    }
  }
}

async function testLabelPrint() {
  if (!isLabelPrinterReady()) {
    toast("Sambungkan printer label dulu untuk test label.");
    togglePrinterDropdown(true);
    switchPrinterTab("label");
    return;
  }

  try {
    if (els.testLabelPrint) {
      els.testLabelPrint.disabled = true;
      els.testLabelPrint.textContent = "Mengirim...";
    }
    const activeCartItem = state.cart.find((item) => isBeverageItem(item));
    const mockTransaction = {
      orderCode: els.orderTableNumber?.value.trim() || els.tableNumber?.value.trim() || "999",
      customer: els.customerName?.value.trim() || "Test Migi",
      serviceType: state.serviceType || "dine_in",
      createdAt: new Date().toISOString()
    };
    const mockItem = activeCartItem || {
      name: "KOPI SUSU MIGI",
      notes: "ICE · REGULAR · LESS SUGAR"
    };
    await enqueueLabelPrint(async () => {
      if (!isLabelPrinterReady()) throw new Error("Koneksi label printer terputus.");
      const bytes = await encodeCupLabelBitmap(mockTransaction, mockItem, 0, 1);
      await writeLabelPrinterChunks(bytes);
    });
    toast(activeCartItem
      ? `Test label ${activeCartItem.name}${activeCartItem.notes ? ` · ${activeCartItem.notes}` : ""} dikirim ke printer.`
      : "Test label contoh dikirim ke printer.");
  } catch (error) {
    toast(`Test label gagal: ${error.message}`);
  } finally {
    if (els.testLabelPrint) {
      els.testLabelPrint.disabled = false;
      els.testLabelPrint.textContent = "Test Label";
    }
  }
}

function idFromName(name) {
  return `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${Date.now().toString(36)}`;
}

function stableIdFromName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `bahan-${Date.now().toString(36)}`;
}

function itemArt(item) {
  const category = String(item.category || "").toLowerCase();
  if (category.includes("photo")) return "art-photo";
  if (category.includes("snack") || category.includes("food")) return "art-food";
  if (category.includes("non") || category.includes("milk") || category.includes("latte")) return "art-milk";
  return "art-coffee";
}

function itemVisual(item) {
  if (item.image) {
    return `<img class="item-image" src="${escapeHtml(item.image)}" alt="" loading="lazy" decoding="async" width="48" height="48" />`;
  }
  return `<span class="item-art ${itemArt(item)}" aria-hidden="true">${escapeHtml(itemLabel(item))}</span>`;
}

function itemLabel(item) {
  return String(item.name || "")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
}

function isPhotoboothItem(item) {
  return Boolean(item?.boothPackage || item?.category?.toLowerCase().includes("photo"));
}

function hasPhotoboothCart() {
  return state.cart.some((entry) => isPhotoboothItem(entry));
}

function photoboothOrderQty() {
  return state.cart.reduce((sum, entry) => sum + (isPhotoboothItem(entry) ? entry.qty : 0), 0);
}

function boothPhotoCount(packageName = els.boothPackage.value) {
  return boothPackagePhotoCounts[packageName] || 2;
}

function employeeIdFromName(name) {
  return stableIdFromName(name || "Kasir");
}

function activeEmployeeId() {
  return employeeIdFromName(activeEmployeeName());
}

function uniqueTransactionId(orderCode = nextDailyOrderCode()) {
  const randomPart = window.crypto?.randomUUID
    ? window.crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${String(orderCode || "order").replace(/[^A-Za-z0-9-]+/g, "-")}-${Date.now().toString(36)}-${randomPart}`;
}

function normalizeDiscountValue(value = "") {
  if (state.discountType === "nominal") return parseRupiah(value);
  const number = Number(String(value || "0").replace(",", "."));
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function parseVoucherValue(value = "", type = "percent") {
  if (type === "nominal") return parseRupiah(value);
  const number = Number(String(value || "0").replace(",", "."));
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function appliedVoucher() {
  return voucherById(state.discountVoucherId);
}

function canUseDiscount() {
  return isLoggedIn() && state.orderType === "normal" && activeDiscountVouchers().length > 0;
}

function clearDiscountState() {
  state.discountType = "none";
  state.discountValue = 0;
  state.discountNote = "";
  state.discountVoucherId = "";
  state.pendingDiscountVoucherId = "";
  if (els.discountVoucherSelect) els.discountVoucherSelect.value = "";
  if (els.voucherDiscountInfo) els.voucherDiscountInfo.textContent = activeDiscountVouchers().length
    ? "Pilih voucher lalu tekan Apply."
    : "Belum ada voucher aktif.";
}

function discountAmount(subtotal) {
  const voucher = appliedVoucher();
  if (state.orderType === "staff_drink" || !voucher) return 0;
  const value = Number(voucher.value || 0);
  if (!Number.isFinite(value) || value <= 0) return 0;
  const amount = voucher.type === "percent" ? subtotal * Math.min(value, 100) / 100 : value;
  return Math.min(subtotal, Math.round(amount));
}

function applyDiscountVoucher(id = "") {
  const voucher = voucherById(id);
  if (!voucher) {
    clearDiscountState();
    renderCart();
    return false;
  }
  state.discountVoucherId = voucher.id;
  state.pendingDiscountVoucherId = "";
  state.discountType = voucher.type;
  state.discountValue = Number(voucher.value || 0);
  state.discountNote = `Voucher ${voucher.code}${voucher.note ? ` - ${voucher.note}` : ""}`;
  if (els.discountVoucherSelect) els.discountVoucherSelect.value = voucher.id;
  renderCart();
  return true;
}

function renderDiscountVoucherControls() {
  const vouchers = activeDiscountVouchers();
  if (els.discountVoucherSelect) {
    const selected = state.discountVoucherId || state.pendingDiscountVoucherId;
    els.discountVoucherSelect.innerHTML = [
      `<option value="">Tanpa voucher</option>`,
      ...vouchers.map((voucher) => `<option value="${escapeHtml(voucher.id)}">${escapeHtml(voucherLabel(voucher))}</option>`),
    ].join("");
    els.discountVoucherSelect.value = vouchers.some((voucher) => voucher.id === selected) ? selected : "";
  }
  const voucher = appliedVoucher();
  const pendingVoucher = !voucher ? voucherById(state.pendingDiscountVoucherId) : null;
  if (els.voucherDiscountInfo) {
    els.voucherDiscountInfo.textContent = voucher
      ? `${voucherLabel(voucher)} diterapkan${voucher.note ? ` - ${voucher.note}` : ""}.`
      : pendingVoucher
        ? `${voucherLabel(pendingVoucher)} dipilih. Tekan Apply untuk memakai voucher.`
      : vouchers.length
        ? "Pilih voucher lalu tekan Apply."
        : "Belum ada voucher aktif.";
  }
  if (els.applyDiscountVoucher) els.applyDiscountVoucher.disabled = !vouchers.length;
  if (els.clearDiscountVoucher) els.clearDiscountVoucher.disabled = !state.discountVoucherId && !state.pendingDiscountVoucherId;
}

function totals() {
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountTotal = discountAmount(subtotal);
  const staffDrink = state.orderType === "staff_drink";
  return {
    subtotal,
    originalTotal: subtotal,
    discountTotal: staffDrink ? 0 : discountTotal,
    grandTotal: staffDrink ? 0 : Math.max(0, subtotal - discountTotal),
  };
}

function subtotalForItems(items = []) {
  return mergeLineItems(items).reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
}

function discountForTransaction(transaction, subtotal) {
  if (isStaffDrinkTransaction(transaction)) return 0;
  const type = transaction?.discountType;
  const value = Number(transaction?.discountValue || 0);
  if (!type || type === "none" || !Number.isFinite(value) || value <= 0) return 0;
  const amount = type === "percent" ? subtotal * Math.min(value, 100) / 100 : value;
  return Math.min(subtotal, Math.round(amount));
}

function totalsForEditedTransaction(transaction, items) {
  const subtotal = subtotalForItems(items);
  const staffDrink = isStaffDrinkTransaction(transaction);
  const discountTotal = staffDrink ? 0 : discountForTransaction(transaction, subtotal);
  return {
    subtotal,
    originalTotal: subtotal,
    discountTotal,
    grandTotal: staffDrink ? 0 : Math.max(0, subtotal - discountTotal),
  };
}

function isStaffDrinkTransaction(transaction) {
  return transaction?.isStaffDrink === true || transaction?.orderType === "staff_drink";
}

function isBillTransaction(transaction = {}) {
  return String(transaction.status || "").toLowerCase() === "bill"
    || String(transaction.payment || "").toLowerCase() === "bill";
}

function isUnpaidTransaction(transaction = {}) {
  return String(transaction.status || "").toLowerCase() === "unpaid" || isBillTransaction(transaction);
}

function isPaidTransaction(transaction = {}) {
  return !isUnpaidTransaction(transaction);
}

function kitchenStatus(transaction = {}) {
  if (!isPaidTransaction(transaction)) return "";
  return String(transaction.kitchenStatus || "").toLowerCase() || "done";
}

function isKitchenPendingTransaction(transaction = {}) {
  return isPaidTransaction(transaction) && kitchenStatus(transaction) !== "done";
}

function isKitchenDoneTransaction(transaction = {}) {
  return isPaidTransaction(transaction) && kitchenStatus(transaction) === "done";
}

function revenueTransactions(list) {
  return (list || []).filter((transaction) => isPaidTransaction(transaction) && !isStaffDrinkTransaction(transaction));
}

function staffDrinkUsedToday(employee = activeEmployeeName(), date = dateKey()) {
  const employeeId = employeeIdFromName(employee);
  return getHistory().some((transaction) => (
    transaction.isStaffDrink === true &&
    transaction.staffDrinkDate === date &&
    (transaction.employeeId === employeeId || transaction.employee === employee)
  ));
}

async function staffDrinkUsedTodayRemote(employee = activeEmployeeName(), date = dateKey()) {
  if (!navigator.onLine) return false;
  const result = await postSupabaseAction("check-staff-drink", {
    employee,
    employeeId: employeeIdFromName(employee),
    date,
  });
  return Boolean(result?.used);
}

async function staffDrinkAlreadyUsedToday(employee = activeEmployeeName(), date = dateKey()) {
  if (staffDrinkUsedToday(employee, date)) return true;
  if (!navigator.onLine) return false;
  await syncPendingTransactions({ pull: false }).catch(() => null);
  if (await staffDrinkUsedTodayRemote(employee, date).catch(() => false)) return true;
  await pullTransactionsFromSupabase({ render: false }).catch(() => null);
  return staffDrinkUsedToday(employee, date);
}

function staffDrinkItemCount() {
  return state.cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
}

function canAddStaffDrinkItem(id = "") {
  if (state.orderType !== "staff_drink") return true;
  if (!state.cart.length) return true;
  return state.cart.length === 1 && state.cart[0]?.id === id && Number(state.cart[0]?.qty || 0) < 1;
}

function staffDrinkItemsLabel(transaction) {
  const firstItem = transaction?.items?.[0];
  if (!firstItem) return "1x Staff Drink";
  return `1x ${firstItem.name}`;
}

function syncOrderTypeUi() {
  const staffDrink = state.orderType === "staff_drink";
  const onlineChannel = isOnlineChannel(state.orderChannel);
  const staffDrinkAvailable = staffDrinkItemCount() === 1;
  if (staffDrink && !staffDrinkAvailable) {
    state.orderType = "normal";
    state.payment = state.payment === "Staff Drink" ? "Tunai" : state.payment;
  }
  els.orderTypeTabs?.querySelectorAll("button[data-order-type]").forEach((button) => {
    if (button.dataset.orderType === "staff_drink") {
      button.disabled = !staffDrinkAvailable;
      button.title = staffDrinkAvailable ? "" : "Staff Drink hanya bisa dipilih untuk tepat 1 item.";
    }
    button.classList.toggle("active", button.dataset.orderType === state.orderType);
  });
  const staffDrinkActive = state.orderType === "staff_drink";
  if (!canUseDiscount()) clearDiscountState();
  renderDiscountVoucherControls();
  if (els.staffDrinkInfo) {
    els.staffDrinkInfo.hidden = !staffDrinkActive && (staffDrinkAvailable || !state.cart.length);
    els.staffDrinkInfo.textContent = staffDrinkAvailable
      ? "Staff Drink hanya bisa digunakan 1 kali per hari per crew dan maksimal 1 item."
      : "Staff Drink hanya bisa dipilih untuk tepat 1 item.";
  }
  if (els.discountBox) els.discountBox.hidden = !canUseDiscount();
  if (els.paymentMethods) els.paymentMethods.hidden = staffDrinkActive || onlineChannel;
  if (staffDrinkActive) state.payment = "Staff Drink";
  else if (onlineChannel) state.payment = state.orderChannel;
  else if (isOnlineChannel(state.payment)) state.payment = "Tunai";
  else if (state.payment === "Staff Drink") state.payment = "Tunai";
  if (els.paidAmount) {
    const wasStaffInput = els.paidAmount.disabled;
    els.paidAmount.value = staffDrinkActive ? "0" : onlineChannel ? totals().grandTotal : wasStaffInput && state.payment === "Tunai" ? "" : els.paidAmount.value;
    els.paidAmount.disabled = staffDrinkActive || onlineChannel;
    if (!staffDrinkActive && !onlineChannel && state.payment !== "Tunai") els.paidAmount.value = totals().grandTotal;
  }
  if (els.paidAmountLabel) els.paidAmountLabel.textContent = staffDrinkActive ? "Payment" : onlineChannel ? state.orderChannel : "Dibayar";
  els.paymentMethods?.querySelectorAll("button[data-payment]").forEach((button) => {
    button.classList.toggle("active", button.dataset.payment === state.payment);
  });
  if (els.quickCashRow) {
    els.quickCashRow.hidden = staffDrinkActive || onlineChannel || state.payment !== "Tunai";
  }
  updateChange();
  const dineTakeBox = document.querySelector("#dineTakeBox");
  if (dineTakeBox) dineTakeBox.hidden = staffDrinkActive;
  syncDineTakeUi();
  syncOnlineOrderFields();
}

function syncDineTakeUi() {
  document.querySelectorAll("#dineTakeTabs button[data-service-type]").forEach((button) => {
    button.classList.toggle("active", button.dataset.serviceType === state.serviceType);
  });
}

function resetOrderAdjustments() {
  state.orderType = "normal";
  state.serviceType = "dine_in";
  clearDiscountState();
  if (els.paidAmount) {
    els.paidAmount.disabled = false;
    els.paidAmount.value = "";
  }
  state.payment = "Tunai";
  syncCheckoutWifiOption({ reset: true });
  syncOrderTypeUi();
}

function renderCategories() {
  const categories = ["Semua", ...getMenuCategories()];
  els.categoryTabs.innerHTML = categories
    .map((category) => `<button class="${category === state.category ? "active" : ""}" data-category="${category}" type="button">${category}</button>`)
    .join("");
}

function syncMenuCategoryField() {
  const isCustom = els.menuCategorySelect.value === "__custom";
  els.menuCategoryCustom.classList.toggle("hidden-field", !isCustom);
  els.menuCategoryCustom.toggleAttribute("required", isCustom);
  els.menuCategory.value = isCustom ? els.menuCategoryCustom.value.trim() : els.menuCategorySelect.value;
}

function renderMenuCategoryOptions(selectedCategory = els.menuCategory.value) {
  const categories = getMenuCategories();
  const hasSelected = categories.includes(selectedCategory);
  els.menuCategorySelect.innerHTML = [
    `<option value="" disabled ${selectedCategory ? "" : "selected"}>Pilih kategori</option>`,
    ...categories.map((category) => `<option value="${escapeHtml(category)}" ${category === selectedCategory ? "selected" : ""}>${escapeHtml(category)}</option>`),
    `<option value="__custom" ${selectedCategory && !hasSelected ? "selected" : ""}>+ Kategori baru</option>`,
  ].join("");
  els.menuCategoryCustom.value = selectedCategory && !hasSelected ? selectedCategory : "";
  syncMenuCategoryField();
}

function renderMenuGrid() {
  const keyword = String(state.search || "").trim().toLowerCase();
  const filtered = getMenu().filter((item) => {
    if (!item) return false;
    const matchesCategory = state.category === "Semua" || item.category === state.category;
    const matchesSearch = !keyword || `${item.name || ""} ${item.category || ""}`.toLowerCase().includes(keyword);
    const matchesActive = item.active !== false;
    return matchesCategory && matchesSearch && matchesActive;
  });

  els.menuGrid.innerHTML = filtered.length
    ? filtered
        .map(
          (item) => {
            const cartItem = state.cart.find((entry) => entry.id === item.id);
            const qty = cartItem?.qty || 0;
            const safeId = escapeHtml(item.id);
            const safeName = escapeHtml(item.name);
            const safeCategory = escapeHtml(item.category);
            return `
            <article class="menu-card ${qty ? "selected" : ""}" data-id="${safeId}" role="button" tabindex="0" aria-label="Tambah ${safeName}">
              ${qty ? `<span class="menu-qty-control"><button class="menu-qty-btn" data-menu-decrease="${safeId}" type="button" title="Kurangi ${safeName}">-</button><strong>${qty}</strong><button class="menu-qty-btn" data-menu-increase="${safeId}" type="button" title="Tambah ${safeName}">+</button></span>` : ""}
              ${itemVisual(item)}
              <span>
                <strong>${safeName}</strong>
                <span>${safeCategory} <b>${money(item.price)}</b></span>
              </span>
            </article>
          `;
          },
        )
        .join("")
    : `<div class="empty-state">Menu tidak ditemukan.</div>`;
}

function syncMenuGridQuantities() {
  if (!els.menuGrid) return;
  const cards = els.menuGrid.querySelectorAll(".menu-card");
  if (!cards.length) {
    renderMenuGrid();
    return;
  }
  const qtyById = new Map();
  state.cart.forEach((entry) => {
    if (entry?.id && !qtyById.has(entry.id)) {
      qtyById.set(entry.id, Number(entry.qty || 0));
    }
  });
  cards.forEach((card) => {
    const id = card.dataset.id;
    const qty = qtyById.get(id) || 0;
    card.classList.toggle("selected", qty > 0);
    const ctrl = card.querySelector(".menu-qty-control");
    if (qty > 0) {
      if (ctrl) {
        const strong = ctrl.querySelector("strong");
        if (strong && strong.textContent !== String(qty)) strong.textContent = String(qty);
      } else {
        const safeId = escapeHtml(id);
        const safeName = escapeHtml(card.querySelector("span > strong")?.textContent || "");
        card.insertAdjacentHTML(
          "afterbegin",
          `<span class="menu-qty-control"><button class="menu-qty-btn" data-menu-decrease="${safeId}" type="button" title="Kurangi ${safeName}">-</button><strong>${qty}</strong><button class="menu-qty-btn" data-menu-increase="${safeId}" type="button" title="Tambah ${safeName}">+</button></span>`,
        );
      }
    } else if (ctrl) {
      ctrl.remove();
    }
  });
}

function renderMenuTable() {
  const recipes = getRecipes();
  const menu = getMenu();
  const categories = [...new Set(menu.map((item) => item.category || "Tanpa Kategori"))].sort((a, b) => a.localeCompare(b, "id-ID"));
  const menuEditCategories = ["Semua", ...categories];
  if (!menuEditCategories.includes(state.menuEditCategory)) state.menuEditCategory = "Semua";
  if (els.menuEditCategoryTabs) {
    els.menuEditCategoryTabs.innerHTML = menuEditCategories
      .map((category) => `<button class="${category === state.menuEditCategory ? "active" : ""}" data-menu-edit-category="${category}" type="button">${category}</button>`)
      .join("");
  }
  const items = menu
    .filter((item) => state.menuEditCategory === "Semua" || (item.category || "Tanpa Kategori") === state.menuEditCategory)
    .filter((item) => {
      const query = state.menuEditSearch.trim().toLowerCase();
      if (!query) return true;
      return [
        item.name,
        item.category,
        money(item.price),
        String(item.price || ""),
      ].some((value) => String(value || "").toLowerCase().includes(query));
    })
    .sort((a, b) => (a.category || "").localeCompare(b.category || "", "id-ID") || a.name.localeCompare(b.name, "id-ID"));
  const rows = items
    .map((item) => {
      const recipeCount = recipes[item.id]?.length || 0;
      return `
          <article class="menu-row">
            <div class="menu-row-main">
              <span class="menu-thumb">${itemVisual(item)}</span>
              <div>
                <strong>${item.name}</strong>
                <span>${item.active === false ? '<span style="color:var(--danger)">[Nonaktif]</span> ' : ''}${item.category} · ${money(item.price)} · ${recipeCount ? `${recipeCount} bahan` : "Belum ada resep"}</span>
              </div>
            </div>
            <div class="history-actions">
              <button class="secondary-button compact" data-toggle-active-menu="${item.id}" type="button">${item.active === false ? 'ON' : 'OFF'}</button>
              <button class="secondary-button compact" data-edit-menu="${item.id}" type="button">Edit</button>
              <button class="secondary-button compact danger-text" data-delete-menu="${item.id}" type="button">Hapus</button>
            </div>
          </article>
        `;
    })
    .join("");

  els.menuTable.innerHTML = rows || `<div class="empty-state">${state.menuEditSearch ? "Menu tidak ditemukan." : "Belum ada menu."}</div>`;
}

function ingredientOptions(selectedId = "") {
  const ingredients = Object.entries(getInventory()).filter(([, item]) => item?.name);
  return ingredients.length
    ? `<option value="" disabled ${selectedId ? "" : "selected"}>Pilih bahan</option>` +
        ingredients
        .map(([id, item]) => `<option value="${id}" ${id === selectedId ? "selected" : ""}>${item.name}</option>`)
        .join("")
    : `<option value="" disabled selected>Tambahkan bahan dulu</option>`;
}

function recipeRowHtml(recipe = {}) {
  const ingredient = getInventory()[recipe.ingredientId];
  const type = recipe.type || "all";
  return `
    <div class="recipe-ingredient-row">
      <label>
        Bahan
        <select class="recipe-ingredient-select">
          ${ingredientOptions(recipe.ingredientId)}
        </select>
      </label>
      <label>
        Dipakai / porsi
        <input class="recipe-qty-input" type="number" min="0.01" step="0.01" placeholder="18" value="${recipe.qty || ""}" />
      </label>
      <label>
        Satuan
        <input class="recipe-unit-preview" type="text" value="${ingredient?.unit || ""}" disabled />
      </label>
      <label>
        Penyajian
        <select class="recipe-service-select">
          <option value="all" ${type === "all" ? "selected" : ""}>Semua</option>
          <option value="dine_in" ${type === "dine_in" ? "selected" : ""}>Dine In</option>
          <option value="take_away" ${type === "take_away" ? "selected" : ""}>Take Away</option>
        </select>
      </label>
      <button class="secondary-button compact danger-text recipe-remove-button" type="button" aria-label="Hapus bahan">Hapus</button>
    </div>
  `;
}

function renderRecipeRows(menuId = els.menuId?.value) {
  if (!els.recipeIngredientRows) return;
  const rows = getRecipes()[menuId] || [];
  renderRecipeRowsFromRows(rows);
}

function renderRecipeRowsFromRows(rows = []) {
  if (!els.recipeIngredientRows) return;
  els.recipeIngredientRows.innerHTML = rows.length ? rows.map(recipeRowHtml).join("") : recipeRowHtml();
  updateRecipeRowUnits();
}

function updateRecipeRowUnits() {
  if (!els.recipeIngredientRows) return;
  const inventory = getInventory();
  els.recipeIngredientRows.querySelectorAll(".recipe-ingredient-row").forEach((row) => {
    const select = row.querySelector(".recipe-ingredient-select");
    const unit = row.querySelector(".recipe-unit-preview");
    if (unit) unit.value = inventory[select?.value]?.unit || "";
  });
}

function recipeDraftRows() {
  const rows = Array.from(els.recipeIngredientRows?.querySelectorAll(".recipe-ingredient-row") || []);
  return rows.map((row) => ({
    ingredientId: row.querySelector(".recipe-ingredient-select")?.value || "",
    qty: row.querySelector(".recipe-qty-input")?.value || "",
    type: row.querySelector(".recipe-service-select")?.value || "all",
  }));
}

function hasMenuFormDraft() {
  if (!els.menuForm) return false;
  const hasMenuInput = Boolean(
    els.menuId?.value ||
      els.menuName?.value.trim() ||
      els.menuCategory?.value.trim() ||
      els.menuPrice?.value.trim() ||
      els.menuImage?.value,
  );
  const hasRecipeInput = recipeDraftRows().some((row) => row.ingredientId || row.qty);
  return hasMenuInput || hasRecipeInput;
}

function collectRecipeRows() {
  const inventory = getInventory();
  const rows = Array.from(els.recipeIngredientRows?.querySelectorAll(".recipe-ingredient-row") || []);
  const filledRows = [];
  for (const row of rows) {
    const ingredientId = row.querySelector(".recipe-ingredient-select")?.value || "";
    const qtyValue = row.querySelector(".recipe-qty-input")?.value || "";
    const type = row.querySelector(".recipe-service-select")?.value || "all";
    const qty = Number(qtyValue);
    if (!ingredientId && !qtyValue) continue;
    if (!inventory[ingredientId] || !Number.isFinite(qty) || qty <= 0) {
      toast("Lengkapi bahan dan jumlah pemakaian, atau kosongkan barisnya.");
      return null;
    }
    filledRows.push({ ingredientId, qty, type });
  }

  const duplicateIngredient = filledRows.find((row, index) => filledRows.findIndex((entry) => entry.ingredientId === row.ingredientId && entry.type === row.type) !== index);
  if (duplicateIngredient) {
    toast("Bahan yang sama dengan penyajian sama cukup diisi satu kali per menu.");
    return null;
  }
  return filledRows;
}

function renderRecipeOptions() {
  if (hasMenuFormDraft()) {
    renderRecipeRowsFromRows(recipeDraftRows());
    return;
  }
  renderRecipeRows(els.menuId?.value || "");
}

function stockStatus(record) {
  const stock = Number(record.stock || 0);
  const unit = record.unit || "";
  const lowLimit = unit === "pcs" ? 5 : 100;
  if (stock <= 0) return { tone: "danger", label: "Habis" };
  if (stock <= lowLimit) return { tone: "danger", label: "Akan habis" };
  return { tone: "good", label: "Aman" };
}

function stockChartPercent(record) {
  const stock = Math.max(0, Number(record.stock || 0));
  const unit = record.unit || "";
  const target = unit === "pcs" ? 20 : 1000;
  if (!target) return 0;
  return Math.min(100, Math.round((stock / target) * 100));
}

function stockEditStep(unit) {
  return unit === "pcs" ? 1 : 0.01;
}

function stockEditMax(stock, unit) {
  const base = unit === "pcs" ? 20 : 1000;
  return Math.max(base, Math.ceil(stock * 2 || 0), Math.ceil(stock + base));
}

function formatStockValue(value, unit = "") {
  return `${Number(value || 0).toLocaleString("id-ID", { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`;
}

function updateStockEditSummary() {
  if (!els.stockEditForm || !els.stockEditSummary) return;
  const original = Number(els.stockEditForm.dataset.originalStock || 0);
  const unit = els.stockEditForm.dataset.unit || "";
  const next = Number(els.stockEditInput?.value || 0);
  const diff = next - original;
  if (!Number.isFinite(next)) {
    els.stockEditSummary.textContent = "Masukkan angka stock yang valid.";
    return;
  }
  if (Math.abs(diff) < 0.0001) {
    els.stockEditSummary.textContent = "Belum ada perubahan.";
    return;
  }
  const direction = diff > 0 ? "Naik" : "Turun";
  els.stockEditSummary.textContent = `${direction} ${formatStockValue(Math.abs(diff), unit)} menjadi ${formatStockValue(next, unit)}.`;
}

function syncStockEditControls(source) {
  if (!els.stockEditSlider || !els.stockEditInput) return;
  const sourceEl = source === "slider" ? els.stockEditSlider : els.stockEditInput;
  const targetEl = source === "slider" ? els.stockEditInput : els.stockEditSlider;
  const max = Number(els.stockEditSlider.max || 0);
  const value = Math.max(0, Number(sourceEl.value || 0));
  if (source === "input" && value > max) els.stockEditSlider.max = String(stockEditMax(value, els.stockEditForm?.dataset.unit || ""));
  targetEl.value = String(value);
  updateStockEditSummary();
}

function openStockEditModal(id) {
  if (!isOwner()) {
    toast("Edit stock aktif hanya untuk Owner.");
    return;
  }
  const record = getInventory()[id];
  if (!record) return;
  const stock = Number(record.stock || 0);
  const unit = record.unit || "";
  const max = stockEditMax(stock, unit);
  const step = stockEditStep(unit);
  els.stockEditForm.dataset.stockId = id;
  els.stockEditForm.dataset.originalStock = String(stock);
  els.stockEditForm.dataset.unit = unit;
  if (els.stockEditName) els.stockEditName.textContent = record.name;
  if (els.stockEditUnit) els.stockEditUnit.textContent = unit || "unit";
  if (els.stockEditCurrent) els.stockEditCurrent.textContent = formatStockValue(stock, unit);
  if (els.stockEditSlider) {
    els.stockEditSlider.min = "0";
    els.stockEditSlider.max = String(max);
    els.stockEditSlider.step = String(step);
    els.stockEditSlider.value = String(stock);
  }
  if (els.stockEditInput) {
    els.stockEditInput.min = "0";
    els.stockEditInput.step = String(step);
    els.stockEditInput.value = String(stock);
  }
  updateStockEditSummary();
  els.stockEditModal?.classList.add("open");
  els.stockEditModal?.setAttribute("aria-hidden", "false");
}

function closeStockEditModal() {
  els.stockEditModal?.classList.remove("open");
  els.stockEditModal?.setAttribute("aria-hidden", "true");
  if (els.stockEditForm) {
    delete els.stockEditForm.dataset.stockId;
    delete els.stockEditForm.dataset.originalStock;
    delete els.stockEditForm.dataset.unit;
  }
}

function openEmployeeDeleteModal(name) {
  if (!isOwner()) {
    toast("Hapus crew hanya untuk Owner.");
    return;
  }
  state.pendingEmployeeDelete = name;
  if (els.employeeDeleteName) els.employeeDeleteName.textContent = name;
  els.employeeDeleteModal?.classList.add("open");
  els.employeeDeleteModal?.setAttribute("aria-hidden", "false");
}

function closeEmployeeDeleteModal() {
  state.pendingEmployeeDelete = "";
  els.employeeDeleteModal?.classList.remove("open");
  els.employeeDeleteModal?.setAttribute("aria-hidden", "true");
}

async function confirmEmployeeDelete() {
  const name = state.pendingEmployeeDelete;
  if (!name) return;
  if (!navigator.onLine) {
    toast("Hapus crew membutuhkan koneksi internet agar data Supabase tetap konsisten.");
    return;
  }
  try {
    await deleteEmployeeInCloud(name);
  } catch {
    toast("Crew belum terhapus. Coba lagi saat koneksi stabil.", "error");
    return;
  }
  rememberDeletedEmployee(name);
  clearEmployeeLeaveStatus(name);
  const roster = saveEmployeeRoster(getEmployeeRoster().filter((entry) => entry !== name), { dirty: true });
  const fallback = roster.find((entry) => !isEmployeeOnLeave(entry)) || "";
  if (localStorage.getItem(storageKeys.employee) === name) {
    if (fallback) localStorage.setItem(storageKeys.employee, fallback);
    else localStorage.removeItem(storageKeys.employee);
    const auth = readJson(storageKeys.auth, null);
    if (auth?.loggedIn && auth.role !== "owner") {
      if (fallback) writeJson(storageKeys.auth, { ...auth, employee: fallback });
      else logout();
    }
  }
  closeEmployeeDeleteModal();
  renderEmployeeControls();
  await Promise.allSettled([
    syncSettingsToCloud({ force: true }),
    loadCloudData(),
  ]);
  renderEmployeeControls();
  toast(`${name} dihapus dari daftar crew.`);
}

async function toggleEmployeeLeave(name) {
  if (!isOwner()) {
    toast("Status libur hanya untuk Owner.");
    return;
  }
  const onLeave = !isEmployeeOnLeave(name);
  setEmployeeLeaveStatus(name, onLeave);
  if (onLeave && localStorage.getItem(storageKeys.employee) === name) {
    const fallback = getEmployeeRoster().find((entry) => entry !== name && !isEmployeeOnLeave(entry)) || "";
    if (fallback) localStorage.setItem(storageKeys.employee, fallback);
    else localStorage.removeItem(storageKeys.employee);
  }
  renderEmployeeControls();
  try {
    await syncSettingsToCloud({ force: true });
    toast(onLeave ? `${name} ditandai libur.` : `${name} aktif kembali.`);
  } catch {
    toast(onLeave ? `${name} ditandai libur lokal, tapi sync belum berhasil.` : `${name} aktif lokal, tapi sync belum berhasil.`);
  }
}

function setPriceListOpen(open) {
  if (!els.priceListToggle || !els.priceListContent) return;
  els.priceListToggle.setAttribute("aria-expanded", open ? "true" : "false");
  els.priceListContent.classList.toggle("open", open);
}

function renderInventory() {
  if (!els.stockTable) return;
  const inventory = getInventory();
  const inventoryRows = Object.entries(inventory).filter(([, record]) => record?.name);
  const stockCategories = ingredientCategories({ includeAll: true });
  if (!stockCategories.includes(state.stockCategory)) state.stockCategory = "Semua";
  if (els.stockCategoryTabs) {
    els.stockCategoryTabs.innerHTML = stockCategories
      .map((category) => `<button class="${category === state.stockCategory ? "active" : ""}" data-stock-category="${category}" type="button">${category}</button>`)
      .join("");
  }
  renderIngredientCategoryOptions();
  const visibleInventoryRows = inventoryRows.filter(([, record]) => state.stockCategory === "Semua" || ingredientCategory(record) === state.stockCategory);
  const lowRows = inventoryRows.filter(([, record]) => stockStatus(record).tone === "danger");
  if (els.stockAlert) {
    els.stockAlert.hidden = lowRows.length === 0;
    els.stockAlert.innerHTML = lowRows.length
      ? `<strong>Alert stok menipis</strong><span>${lowRows.map(([, record]) => `${record.name}: ${Number(record.stock || 0).toLocaleString("id-ID")} ${record.unit || ""}`).join(" · ")}</span>`
      : "";
  }
  if (els.stockAvailabilityList) {
    els.stockAvailabilityList.innerHTML = visibleInventoryRows.length
      ? visibleInventoryRows
          .map(([id, record], index) => {
            const status = stockStatus(record);
            const percent = stockChartPercent(record);
            return `
            <article class="stock-chart-row stock-${status.tone}" data-edit-active-stock="${id}" tabindex="0" role="button" aria-label="Edit stock aktif ${record.name}" style="--stock-row-delay:${Math.min(index * 22, 180)}ms">
              <div class="stock-chart-copy">
                <strong>${record.name}</strong>
                <span>${ingredientCategory(record)} · Sisa stok aktif · ${status.label}</span>
              </div>
              <div class="stock-chart-meter" aria-label="${record.name} ${percent}%">
                <span class="stock-chart-fill" style="width:${percent}%;min-width:${percent ? 6 : 0}px"></span>
              </div>
              <strong class="stock-chart-value">${Number(record.stock || 0).toLocaleString("id-ID")} ${record.unit || ""}</strong>
            </article>
          `;
          })
          .join("")
      : `<div class="empty-state">Belum ada bahan baku${state.stockCategory === "Semua" ? "" : ` kategori ${state.stockCategory}`}.</div>`;
  }
  els.stockTable.innerHTML = inventoryRows.length
    ? inventoryRows
        .map(([id, record]) => {
          const unit = record.unit || "unit";
          const price = record.buyPrice ? `${money(record.buyPrice)}/${unit}` : `Belum ada harga/${unit}`;
          const updated = new Date(record.updatedAt || Date.now()).toLocaleDateString("id-ID");
          return `
        <article class="stock-row price-list-row">
          <div class="menu-row-main">
            <span class="menu-thumb item-art art-coffee"></span>
            <div>
              <strong>${record.name}</strong>
              <span>${ingredientCategory(record)} · ${price} · satuan ${unit} · update ${updated}</span>
            </div>
          </div>
          <div class="stock-row-actions">
            ${
              isOwner()
                ? `<button class="secondary-button compact" data-edit-stock="${id}" type="button">Edit Harga</button>
                   <button class="secondary-button compact danger-text" data-delete-stock="${id}" type="button">Hapus</button>`
                : ""
            }
          </div>
        </article>
      `;
        })
        .join("")
    : `<div class="empty-state">Belum ada daftar harga bahan.</div>`;

}

function selectedCashflowMonth() {
  const activePeriod = els.cashflowPeriodTabs?.querySelector("button.active")?.dataset?.cashflowPeriod || "month";
  if (activePeriod === "day") return (els.cashflowDate?.value || dateKey()).slice(0, 7);
  return els.cashflowMonth?.value || monthKey();
}

function cashflowSalesSourceForMonth(month = selectedCashflowMonth()) {
  const periodKey = `month:${month}`;
  const mergeWithLocal = (source = []) => {
    const byId = new Map();
    (source || []).forEach((entry) => {
      if (entry?.id) byId.set(entry.id, entry);
    });
    getHistory().forEach((entry) => {
      if (!entry?.id || byId.has(entry.id) || transactionReportMonth(entry) !== month) return;
      byId.set(entry.id, entry);
    });
    return [...byId.values()];
  };
  if (state.cashflowSalesPeriodKey === periodKey && Array.isArray(state.cashflowSalesTransactions)) {
    return mergeWithLocal(state.cashflowSalesTransactions);
  }
  return mergeWithLocal(analyticsSourceForMonth(month));
}

async function refreshCashflowSalesPeriod({ month = selectedCashflowMonth(), render = true, silent = true } = {}) {
  if (!navigator.onLine) return false;
  const requestId = state.cashflowSalesRequestId + 1;
  state.cashflowSalesRequestId = requestId;
  const periodKey = `month:${month}`;
  if (render) renderCashflow();
  try {
    const { startDate, endDate } = monthDateRange(month);
    const result = await postSupabaseAction("get-transactions", {
      startDate,
      endDate,
      limit: 5000,
    });
    if (!result?.success || !Array.isArray(result.transactions)) throw new Error(result?.error || "Ambil arsip arus kas gagal.");
    if (requestId !== state.cashflowSalesRequestId) return false;
    await cacheCloudTransactionsWithPending(result.transactions);
    state.cashflowSalesPeriodKey = periodKey;
    state.cashflowSalesTransactions = null;
    if (Array.isArray(result.deletedTransactions)) mergeDeletedTransactionTombstones(result.deletedTransactions);
    if (render) renderCashflow();
    return true;
  } catch (error) {
    if (!silent) toast(error.message || "Arsip arus kas belum bisa dimuat.");
    return false;
  }
}

function refreshCashflowSalesForSelection(options = {}) {
  return refreshCashflowSalesPeriod({ ...options, month: selectedCashflowMonth() });
}

function refreshActiveCashflowSales() {
  if (!document.querySelector("#view-cashflow")?.classList.contains("active")) return;
  refreshCashflowSalesForSelection({ silent: true }).catch(() => null);
}

function renderCashflow() {
  const activePeriod = els.cashflowPeriodTabs?.querySelector("button.active")?.dataset?.cashflowPeriod || "month";
  const isDaily = activePeriod === "day";
  const selectedMonthValue = els.cashflowMonth?.value || dateKey().slice(0, 7);
  const selectedDateValue = els.cashflowDate?.value || dateKey();
  if (els.cashflowMonth) els.cashflowMonth.hidden = isDaily;
  if (els.cashflowDate) els.cashflowDate.hidden = !isDaily;
  const periodLabel = isDaily ? "tanggal ini" : "bulan ini";
  const isInPeriod = (entry) => {
    const entryDate = dateKey(entry.createdAt || entry.created_at);
    return isDaily ? entryDate === selectedDateValue : entryDate.slice(0, 7) === selectedMonthValue;
  };
  const isSaleInPeriod = (entry) => {
    const entryDate = transactionReportDate(entry);
    return isDaily ? entryDate === selectedDateValue : entryDate.slice(0, 7) === selectedMonthValue;
  };
  const salesSourceMonth = isDaily ? selectedDateValue.slice(0, 7) : selectedMonthValue;
  const periodExpenses = getCashflowExpenses().filter(isInPeriod);
  const periodSales = revenueTransactions(cashflowSalesSourceForMonth(salesSourceMonth)).filter(isSaleInPeriod);
  const salesIn = periodSales.reduce((sum, entry) => sum + entry.grandTotal, 0);
  const totalOut = periodExpenses.reduce((sum, entry) => sum + entry.amount, 0);
  const net = salesIn - totalOut;

  if (els.cfTotalIn) els.cfTotalIn.textContent = money(salesIn);
  if (els.cfInCount) els.cfInCount.textContent = `${periodSales.length} transaksi ${periodLabel}`;
  if (els.cfTotalOut) els.cfTotalOut.textContent = money(totalOut);
  if (els.cfOutCount) els.cfOutCount.textContent = `${periodExpenses.length} pengeluaran ${periodLabel}`;
  if (els.cfNet) els.cfNet.textContent = money(net);
  if (els.cfNetLabel) els.cfNetLabel.textContent = `${net >= 0 ? "surplus" : "defisit"} ${periodLabel}`;

  const activeFilter = els.cfFilterTabs?.querySelector("button.active")?.dataset?.cfFilter || "all";
  const salesByCreatedDay = new Map();
  periodSales.forEach((entry) => {
    const dk = dateKey(entry.createdAt);
    if (!salesByCreatedDay.has(dk)) salesByCreatedDay.set(dk, []);
    salesByCreatedDay.get(dk).push(entry);
  });
  const displayCodesById = new Map();
  salesByCreatedDay.forEach((dayEntries) => {
    paidOrderDisplayCodes(dayEntries).forEach((code, id) => displayCodesById.set(id, code));
  });
  const salesList = periodSales
    .map((entry) => ({ type: "in", category: "Masuk", label: `Penjualan · ${displayCodesById.get(entry.id) || entry.id}`, amount: entry.grandTotal, note: entry.customer, createdAt: entry.createdAt || entry.created_at, reportDate: transactionReportDate(entry) }));
  const expenseList = periodExpenses.map((entry) => ({
    type: "out",
    category: entry.category || "Lain-lain",
    label: entry.note,
    amount: entry.amount,
    note: `${entry.category}${entry.qty ? ` · ${Number(entry.qty).toLocaleString("id-ID")} ${entry.unit || ""}` : ""}`,
    createdAt: entry.createdAt || entry.created_at,
    id: entry.id,
  }));

  let combined = [...salesList, ...expenseList].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  if (activeFilter === "in") combined = combined.filter((entry) => entry.type === "in");
  if (!["all", "in"].includes(activeFilter)) combined = combined.filter((entry) => entry.type === "out" && entry.category === activeFilter);

  // Filter by search query
  const searchQuery = (els.cashflowSearch?.value || "").trim().toLowerCase();
  if (searchQuery) {
    combined = combined.filter((entry) =>
      (entry.label || "").toLowerCase().includes(searchQuery) ||
      (entry.note || "").toLowerCase().includes(searchQuery) ||
      (entry.category || "").toLowerCase().includes(searchQuery)
    );
  }

  if (els.cashflowList) {
    const grouped = combined.reduce((map, entry) => {
      const key = entry.reportDate || dateKey(entry.createdAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(entry);
      return map;
    }, new Map());
    els.cashflowList.innerHTML = combined.length
      ? [...grouped.entries()].map(([day, entries]) => {
          const dayTotalIn = entries.filter((entry) => entry.type === "in").reduce((sum, entry) => sum + entry.amount, 0);
          const dayTotalOut = entries.filter((entry) => entry.type === "out").reduce((sum, entry) => sum + entry.amount, 0);
          return `
            <section class="cashflow-day-group">
              <div class="cashflow-day-header">
                <strong>${new Date(`${day}T12:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "2-digit", month: "short" })}</strong>
                <span>Masuk ${money(dayTotalIn)} · Keluar ${money(dayTotalOut)}</span>
              </div>
              ${entries.map((entry) => `
                <article class="history-card ${entry.type === "in" ? "cashflow-card-in" : "cashflow-card-out"}">
                  <div class="history-card-content">
                    <strong>${entry.type === "in" ? "+" : "-"}${money(entry.amount)}</strong>
                    <p>${entry.label}</p>
                    <p class="history-card-note">${entry.note} · ${new Date(entry.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  ${entry.type === "out" ? `<button class="secondary-button compact danger-text" data-delete-expense="${entry.id}" type="button">Hapus</button>` : ""}
                </article>
              `).join("")}
            </section>
          `;
        }).join("")
      : `<div class="empty-state">Belum ada mutasi kas di ${periodLabel}.</div>`;
  }
}

function syncCfExpenseNoteField() {
  if (!els.cfExpenseCategory || !els.cfExpenseNote) return;
  const category = els.cfExpenseCategory.value;
  if (category === "Bahan Baku") {
    const inventory = getInventory();
    const items = Object.entries(inventory).filter(([, record]) => record?.name);
    if (els.cfIngredientQtyWrap) els.cfIngredientQtyWrap.hidden = false;
    const currentValue = els.cfExpenseNote.value;
    const options = items.length
      ? items.map(([id, item]) => `<option value="${id}">${item.name}</option>`).join("")
      : `<option value="" disabled selected>Input bahan di Daftar Harga dulu</option>`;

    if (els.cfExpenseNote.tagName === "INPUT") {
      const select = document.createElement("select");
      select.id = "cfExpenseNote";
      select.name = "cfExpenseNote";
      select.className = els.cfExpenseNote.className;
      select.required = true;
      select.innerHTML = options;
      els.cfExpenseNote.replaceWith(select);
      els.cfExpenseNote = select;
    } else {
      els.cfExpenseNote.innerHTML = options;
    }

    if (items.some(([id]) => id === currentValue)) els.cfExpenseNote.value = currentValue;
    const selected = inventory[els.cfExpenseNote.value];
    if (els.cfExpenseUnit) els.cfExpenseUnit.value = selected?.unit || "gram";
    return;
  }
  if (els.cfIngredientQtyWrap) els.cfIngredientQtyWrap.hidden = true;
  if (els.cfExpenseQty) els.cfExpenseQty.value = "";
  if (els.cfExpenseUnit) els.cfExpenseUnit.value = "gram";
  if (els.cfExpenseNote.tagName === "SELECT") {
    const input = document.createElement("input");
    input.id = "cfExpenseNote";
    input.name = "cfExpenseNote";
    input.type = "text";
    input.className = els.cfExpenseNote.className;
    input.placeholder = "Beli gelas, bayar listrik, dll";
    input.required = true;
    els.cfExpenseNote.replaceWith(input);
    els.cfExpenseNote = input;
  } else {
    els.cfExpenseNote.placeholder = "Beli gelas, bayar listrik, dll";
  }
}

function ingredientCategory(record) {
  return record?.category || "Lainnya";
}

function ingredientCategories({ includeAll = false } = {}) {
  const fromInventory = Object.values(getInventory())
    .map((record) => ingredientCategory(record))
    .filter(Boolean);
  const categories = [...new Set([...defaultIngredientCategories, ...fromInventory])];
  return includeAll ? ["Semua", ...categories] : categories;
}

function syncIngredientCategoryField() {
  if (!els.ingredientCategorySelect || !els.ingredientCategory) return;
  const isCustom = els.ingredientCategorySelect.value === "__custom";
  els.ingredientCategoryCustom?.classList.toggle("hidden-field", !isCustom);
  els.ingredientCategoryCustom?.toggleAttribute("required", isCustom);
  els.ingredientCategory.value = isCustom ? els.ingredientCategoryCustom?.value.trim() || "" : els.ingredientCategorySelect.value;
}

function renderIngredientCategoryOptions(selectedCategory = els.ingredientCategory?.value || "Lainnya") {
  if (!els.ingredientCategorySelect) return;
  const categories = ingredientCategories();
  const hasSelected = categories.includes(selectedCategory);
  els.ingredientCategorySelect.innerHTML = [
    `<option value="" disabled ${selectedCategory ? "" : "selected"}>Pilih kategori bahan</option>`,
    ...categories.map((category) => `<option value="${category}" ${category === selectedCategory ? "selected" : ""}>${category}</option>`),
    `<option value="__custom" ${selectedCategory && !hasSelected ? "selected" : ""}>+ Kategori baru</option>`,
  ].join("");
  if (els.ingredientCategoryCustom) els.ingredientCategoryCustom.value = selectedCategory && !hasSelected ? selectedCategory : "";
  syncIngredientCategoryField();
}

function customOrderIngredientOptions(selectedId = "") {
  const inventory = Object.entries(getInventory()).filter(([, record]) => record?.name && ingredientCategory(record) === "Bean Kopi");
  return inventory.length
    ? [
        `<option value="" disabled ${selectedId ? "" : "selected"}>Pilih bean kopi</option>`,
        ...inventory
          .sort(([, a], [, b]) => String(a.name || "").localeCompare(String(b.name || ""), "id-ID"))
          .map(([id, record]) => `<option value="${id}" ${id === selectedId ? "selected" : ""}>${record.name}</option>`),
      ].join("")
    : `<option value="">Belum ada bahan kategori Bean Kopi</option>`;
}

function customStockUsageLabel(item) {
  const inventory = getInventory();
  const usage = Array.isArray(item?.customStockUsage) ? item.customStockUsage : [];
  return usage
    .map((entry) => {
      const record = inventory[entry.ingredientId] || {};
      const name = entry.ingredientName || record.name || "Bahan";
      const unit = entry.unit || record.unit || "";
      return `${name} ${Number(entry.qty || 0).toLocaleString("id-ID")} ${unit}`.trim();
    })
    .filter(Boolean)
    .join(" · ");
}

function lineItemMergeKey(item = {}) {
  const stockUsage = Array.isArray(item.customStockUsage) && item.customStockUsage.length
    ? JSON.stringify(item.customStockUsage.map((entry) => ({
        ingredientId: entry.ingredientId || "",
        qty: Number(entry.qty || 0),
        unit: entry.unit || "",
      })))
    : "";
  return [
    String(item.name || "").trim().toLowerCase(),
    String(item.category || "").trim().toLowerCase(),
    Number(item.price || 0),
    item.isCustomOrder ? "custom" : "menu",
    String(item.notes || "").trim().toLowerCase(),
    stockUsage,
  ].join("|");
}

function mergeLineItems(items = []) {
  const merged = new Map();
  (Array.isArray(items) ? items : []).forEach((rawItem) => {
    if (!rawItem) return;
    const item = {
      ...rawItem,
      ...(Array.isArray(rawItem.customStockUsage)
        ? { customStockUsage: rawItem.customStockUsage.map((u) => ({ ...u })) }
        : {}),
    };
    const key = lineItemMergeKey(item);
    const qty = Number(item.qty || 0);
    if (!key || qty <= 0) return;
    const current = merged.get(key);
    if (current) current.qty += qty;
    else merged.set(key, { ...item, qty });
  });
  return [...merged.values()];
}

function isCustomOrderSecondBeanActive() {
  return Boolean(els.customOrderSecondBeanWrap && !els.customOrderSecondBeanWrap.hidden);
}

function toggleCustomOrderSecondBean(show) {
  const active = Boolean(show);
  if (els.customOrderSecondBeanWrap) els.customOrderSecondBeanWrap.hidden = !active;
  if (els.customOrderAddSecondBean) els.customOrderAddSecondBean.hidden = active;
  els.customOrderIngredient2?.toggleAttribute("required", active);
  els.customOrderIngredientQty2?.toggleAttribute("required", active);
  if (!active) {
    if (els.customOrderIngredient2) els.customOrderIngredient2.value = "";
    if (els.customOrderIngredientQty2) els.customOrderIngredientQty2.value = "";
    if (els.customOrderIngredientUnit2) els.customOrderIngredientUnit2.value = "-";
  } else {
    if (els.customOrderIngredient2 && !els.customOrderIngredient2.options.length) {
      els.customOrderIngredient2.innerHTML = customOrderIngredientOptions();
    }
    els.customOrderIngredient2?.focus();
  }
  syncCustomOrderIngredientUnit();
}

function syncCustomOrderIngredientUnit() {
  const inventory = getInventory();
  const record1 = inventory[els.customOrderIngredient?.value];
  const secondActive = isCustomOrderSecondBeanActive();
  const record2 = secondActive ? inventory[els.customOrderIngredient2?.value] : null;
  if (els.customOrderIngredientUnit) els.customOrderIngredientUnit.value = record1?.unit || "-";
  if (els.customOrderIngredientUnit2) els.customOrderIngredientUnit2.value = record2?.unit || "-";
  if (els.customOrderInfo) {
    const hasBeanOptions = Object.values(inventory).some((item) => item?.name && ingredientCategory(item) === "Bean Kopi");
    if (!hasBeanOptions) {
      els.customOrderInfo.textContent = "Belum ada bahan kategori Bean Kopi. Atur kategori bahan baku dulu.";
      return;
    }
    if (secondActive) {
      const parts = [record1, record2]
        .filter(Boolean)
        .map((rec) => `${rec.name} (${Number(rec.stock || 0).toLocaleString("id-ID")} ${rec.unit || ""})`.trim());
      if (record1 && record2) {
        const qty1 = Number(els.customOrderIngredientQty?.value || 0);
        const qty2 = Number(els.customOrderIngredientQty2?.value || 0);
        const sameUnit = (record1.unit || "") === (record2.unit || "") && record1.unit;
        const totalText = qty1 > 0 && qty2 > 0 && sameUnit
          ? ` Total blend: ${Number(qty1 + qty2).toLocaleString("id-ID")} ${record1.unit}.`
          : "";
        els.customOrderInfo.textContent = `Stock tersedia: ${parts.join(" · ")}.${totalText}`;
      } else if (parts.length) {
        els.customOrderInfo.textContent = `Stock tersedia: ${parts.join(" · ")}. Pilih bean ke-2 untuk Houseblend.`;
      } else {
        els.customOrderInfo.textContent = "Pilih 2 bean kopi untuk menyatukan Houseblend.";
      }
      return;
    }
    els.customOrderInfo.textContent = record1
      ? `Stock tersedia ${Number(record1.stock || 0).toLocaleString("id-ID")} ${record1.unit || ""}. Hanya bahan kategori Bean Kopi yang bisa dijual custom.`
      : "Pilih bean kopi yang akan dijual custom.";
  }
}

function openCustomOrderModal() {
  if (!Object.values(getInventory()).some((record) => record?.name && ingredientCategory(record) === "Bean Kopi")) {
    toast("Belum ada bahan Bean Kopi. Minta Owner untuk mengatur kategori bahan baku di tab Bahan Baku.", "warning");
    return;
  }
  els.customOrderForm?.reset();
  if (els.customOrderPrice) els.customOrderPrice.value = "";
  if (els.customOrderIngredientQty) els.customOrderIngredientQty.value = "";
  if (els.customOrderIngredient) els.customOrderIngredient.innerHTML = customOrderIngredientOptions();
  if (els.customOrderIngredient2) els.customOrderIngredient2.innerHTML = customOrderIngredientOptions();
  toggleCustomOrderSecondBean(false);
  els.customOrderModal?.classList.add("open");
  els.customOrderModal?.setAttribute("aria-hidden", "false");
  els.customOrderIngredient?.focus();
}

function closeCustomOrderModal() {
  els.customOrderModal?.classList.remove("open");
  els.customOrderModal?.setAttribute("aria-hidden", "true");
}

function addCustomOrderToCart(event) {
  event.preventDefault();
  const inventory = getInventory();
  const price = parseRupiah(els.customOrderPrice?.value);
  const ingredientId = els.customOrderIngredient?.value;
  const ingredient = inventory[ingredientId];
  const ingredientQty = Number(els.customOrderIngredientQty?.value || 0);
  if (!price || !ingredient || ingredientCategory(ingredient) !== "Bean Kopi" || !Number.isFinite(ingredientQty) || ingredientQty <= 0) {
    toast("Pilih bean kopi, isi jumlah bahan, dan harga jual.");
    return;
  }

  const customStockUsage = [{
    ingredientId,
    ingredientName: ingredient.name,
    qty: ingredientQty,
    unit: ingredient.unit || "",
  }];
  let name = `${ingredient.name} ${Number(ingredientQty).toLocaleString("id-ID")} ${ingredient.unit || ""}`.trim();

  if (isCustomOrderSecondBeanActive()) {
    const ingredientId2 = els.customOrderIngredient2?.value;
    const ingredient2 = inventory[ingredientId2];
    const ingredientQty2 = Number(els.customOrderIngredientQty2?.value || 0);
    if (!ingredient2 || ingredientCategory(ingredient2) !== "Bean Kopi" || !Number.isFinite(ingredientQty2) || ingredientQty2 <= 0) {
      toast("Pilih bean kopi ke-2 dan isi jumlah bahannya.");
      return;
    }
    if (ingredientId2 === ingredientId) {
      toast("Pilih 2 bean kopi yang berbeda untuk Houseblend.", "warning");
      return;
    }
    customStockUsage.push({
      ingredientId: ingredientId2,
      ingredientName: ingredient2.name,
      qty: ingredientQty2,
      unit: ingredient2.unit || "",
    });
    name = `Houseblend (${ingredient.name} + ${ingredient2.name})`;
  }

  state.cart.push({
    id: `custom-${stableIdFromName(name)}-${Date.now().toString(36)}`,
    name,
    category: "Bean Kopi",
    price,
    qty: 1,
    isCustomOrder: true,
    customStockUsage,
  });
  closeCustomOrderModal();
  renderCart();
  renderMenuGrid();
  toast("Custom Order ditambahkan ke keranjang.");
}

function renderCart() {
  state.cart = mergeLineItems(state.cart);
  els.checkoutPanel?.classList.toggle("has-items", state.cart.length > 0);
  els.checkoutPanel?.classList.toggle("has-booth", hasPhotoboothCart());
  els.orderModal?.classList.toggle("has-booth", hasPhotoboothCart());
  els.cartTitle.textContent = state.cart.length ? `${state.cart.reduce((sum, item) => sum + item.qty, 0)} item` : "Keranjang kosong";
  els.cartList.innerHTML = state.cart.length
    ? state.cart
        .map(
          (item) => {
            const showPanel = item.qty > 1;
            const unitRows = showPanel
              ? Array.from({ length: item.qty }, (_, i) => {
                  const noteHtml = item.notes
                    ? `<span class="cup-unit-note">${escapeHtml(item.notes)}</span>`
                    : `<span class="cup-unit-note cup-unit-note--empty">Belum dikustomisasi</span>`;
                  return `<div class="cup-unit-row">
                    <div class="cup-unit-info">
                      <span class="cup-unit-name">${escapeHtml(item.name)}</span>
                      ${noteHtml}
                    </div>
                    <button class="cup-edit-btn" type="button" data-action="customize-unit" data-id="${item.id}" data-unit="${i}" title="Edit catatan unit ini">
                      <i class="ph ph-note-pencil"></i>
                    </button>
                  </div>`;
                }).join("")
              : "";
            const editBtn = isBeverageItem(item) || showPanel
              ? `<button class="cart-item-edit-btn${showPanel ? " has-dropdown" : ""}" data-action="${showPanel ? "customize-dropdown" : "customize"}" data-id="${item.id}" type="button" title="Kustomisasi">
                  <i class="ph ph-note-pencil"></i>${showPanel ? `<i class="ph ph-caret-down cup-dd-caret"></i>` : ""}
                </button>`
              : "";
            const unitPanel = showPanel
              ? `<div class="cup-unit-panel" id="cup-dd-${item.id}" hidden>
                  ${unitRows}
                </div>`
              : "";
            return `
            <div class="cart-item${showPanel ? " has-unit-panel" : ""}">
              <div>
                <strong>${item.name}</strong>
                <span>${money(item.price)} x ${item.qty}${item.isCustomOrder ? " · Custom" : ""}</span>
                ${item.notes ? `<div class="item-notes-badge">${escapeHtml(item.notes)}</div>` : ""}
                ${item.customStockUsage ? `<small class="cart-stock-note">${customStockUsageLabel(item)}</small>` : ""}
              </div>
              <div class="item-controls">
                <button class="qty-button" data-action="decrease" data-id="${item.id}" type="button">-</button>
                <strong>${item.qty}</strong>
                <button class="qty-button" data-action="increase" data-id="${item.id}" type="button" ${state.orderType === "staff_drink" ? "disabled" : ""}>+</button>
                ${editBtn}
              </div>
              ${unitPanel}
            </div>
          `;
          }
        )
        .join("")
    : `<div class="empty-state cart-empty-state">
        <i class="ph ph-coffee cart-empty-icon" aria-hidden="true"></i>
        <p class="cart-empty-title">Belum ada pesanan</p>
        <p class="cart-empty-hint">Ketuk menu di sebelah kiri untuk menambahkan ke keranjang</p>
      </div>`;

  const total = totals();
  els.subtotal.textContent = money(total.subtotal);
  if (els.discountLine) els.discountLine.hidden = !total.discountTotal;
  if (els.discountTotal) els.discountTotal.textContent = `-${money(total.discountTotal)}`;
  els.grandTotal.textContent = money(total.grandTotal);
  els.cartSubtotal.textContent = money(total.subtotal);
  els.cartGrandTotal.textContent = money(total.grandTotal);
  syncOnlineOrderFields();

  // Delight: "uang masuk" — grand total pop saat nilai berubah (ada item di cart)
  if (state.cart.length > 0) {
    [els.cartGrandTotal, els.grandTotal].forEach((el) => {
      if (!el) return;
      el.classList.remove("total-updated");
      void el.offsetWidth; // force reflow agar animasi restart pada tap cepat
      el.classList.add("total-updated");
      el.addEventListener("animationend", () => el.classList.remove("total-updated"), { once: true });
    });
  }

  els.checkoutBtn.disabled = !state.cart.length;
  els.checkoutBtn.innerHTML = state.cart.length
    ? `<i class="ph ph-caret-right" aria-hidden="true"></i>${state.activeDraftId ? "Update Bill" : "Proses Pesanan"}`
    : `<i class="ph ph-caret-right" aria-hidden="true"></i>Pilih menu dulu`;
  syncOrderTypeUi();
  updateLabelPrinterCheckoutWarning();
}

function openOrderModal() {
  const activeDraft = state.activeDraftId ? getOrderDrafts().find((entry) => entry.id === state.activeDraftId) : null;
  if (!state.activeDraftId) state.payingDraftMode = false;
  els.orderCustomerName.value = els.customerName.value || "Teman Migi";
  if (els.orderShift) els.orderShift.value = activeDraft?.shift || currentShiftName();
  els.orderTableNumber.value = activeDraft?.orderCode || activeDraft?.table || nextDailyOrderCode(new Date(), state.orderChannel);
  // Reset metode bayar ke Tunai setiap kali modal dibuka (kecuali order online),
  // agar tombol quick cash selalu muncul di awal checkout.
  if (!isOnlineChannel(state.orderChannel) && state.orderType !== "staff_drink") {
    state.payment = state.orderChannel === "Online" && state.payingDraftMode ? "QRIS" : "Tunai";
  }
  syncCheckoutWifiOption({ reset: true });
  syncOrderTypeUi();
  updateLabelPrinterCheckoutWarning();
  // Tampilkan banner printer struk jika belum tersambung
  syncReceiptPrinterWarning();
  els.modalOrderList.innerHTML = state.cart.length
    ? state.cart
        .map(
          (item) => `
            <article class="modal-order-row">
              <div class="modal-order-copy">
                <strong>${item.name}</strong>
                <span>${item.category} · ${money(item.price)}${item.customStockUsage ? ` · ${customStockUsageLabel(item)}` : ""}</span>
              </div>
              <div class="modal-order-qty">${item.qty}x</div>
              <strong class="modal-order-price">${money(item.price * item.qty)}</strong>
            </article>
          `,
        )
        .join("")
      : `<div class="empty-state">Keranjang kosong.</div>`;

  // Safety guard: pastikan tombol-tombol modal selalu dalam keadaan siap saat
  // modal dibuka, walau sebelumnya ada proses yang tidak ter-reset dengan benar.
  if (!state.orderProcessing) {
    const submitButton = els.orderForm?.querySelector('button[type="submit"]');
    [submitButton, els.billOrderBtn, els.clearCart, els.cancelOrderModal].forEach((btn) => {
      if (btn) btn.disabled = false;
    });
    if (submitButton) {
      submitButton.textContent = submitButton.dataset.idleText || "Bayar & Cetak";
    }
    if (els.billOrderBtn) {
      els.billOrderBtn.textContent = els.billOrderBtn.dataset.idleText || "Bayar Nanti";
    }
  }
  syncOnlineOrderFields();

  els.orderModal.classList.add("open");
  els.orderModal.setAttribute("aria-hidden", "false");
}

function closeOrderModal() {
  state.payingDraftMode = false;
  // Play exit animation then hide. Falls back instantly if motion is reduced.
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = prefersReduced ? 0 : 200;
  els.orderModal.classList.add("is-closing");
  setTimeout(() => {
    els.orderModal.classList.remove("open", "is-closing");
    els.orderModal.setAttribute("aria-hidden", "true");
  }, delay);
}

function ensurePhotoboothCode(item) {
  if (!isPhotoboothItem(item)) return;
  if (item.boothPackage) els.boothPackage.value = item.boothPackage;
  if (!state.pendingBoothCode) state.pendingBoothCode = generateBoothCode();
  els.latestBoothCode.textContent = state.pendingBoothCode;
  upsertPendingBoothSession();
}

function syncPhotoboothCodeFromCart() {
  const boothItem = state.cart.find((entry) => isPhotoboothItem(entry));
  if (boothItem) {
    ensurePhotoboothCode(boothItem);
    return;
  }
  removePendingBoothSession();
  state.pendingBoothCode = "";
  els.latestBoothCode.textContent = "Belum ada";
}

function upsertPendingBoothSession(transaction = null) {
  if (!state.pendingBoothCode || !hasPhotoboothCart()) return "";
  const code = state.pendingBoothCode;
  const packageName = els.boothPackage.value || "classic";
  const now = new Date();
  const localSessions = getBoothSessions();
  const legacySessions = getLegacyBoothSessions();
  const customer = transaction?.customer || els.customerName.value.trim() || "Teman Migi";
  const transactionId = transaction?.id || "PENDING";
  const localIndex = localSessions.findIndex((session) => session.id === code);
  const legacyIndex = legacySessions.findIndex((session) => session.code === code);
  const localSession = {
    id: code,
    createdAt: transaction?.createdAt || localSessions[localIndex]?.createdAt || now.toISOString(),
    customer,
    package: packageName,
    photoCount: boothPhotoCount(packageName),
    printQuantity: transaction?.boothPrintQuantity || photoboothOrderQty(),
    transactionId,
    status: localSessions[localIndex]?.status || "Belum dipakai",
    image: localSessions[localIndex]?.image || "",
  };
  const legacySession = {
    code,
    status: legacySessions[legacyIndex]?.status || "unused",
    createdAt: legacySessions[legacyIndex]?.createdAt || now.getTime(),
    customer,
    package: packageName,
    photoCount: boothPhotoCount(packageName),
    printQuantity: transaction?.boothPrintQuantity || photoboothOrderQty(),
    transactionId,
  };

  if (localIndex >= 0) localSessions[localIndex] = { ...localSessions[localIndex], ...localSession };
  else localSessions.unshift(localSession);
  if (legacyIndex >= 0) legacySessions[legacyIndex] = { ...legacySessions[legacyIndex], ...legacySession };
  else legacySessions.unshift(legacySession);

  writeJson(storageKeys.booth, localSessions.slice(0, 50));
  saveLegacyBoothSessions(legacySessions.slice(0, 100));
  sendBoothServerAction("create", code, legacySession);
  return code;
}

function removePendingBoothSession() {
  if (!state.pendingBoothCode) return;
  const code = state.pendingBoothCode;
  writeJson(
    storageKeys.booth,
    getBoothSessions().filter((session) => !(session.id === code && session.status !== "Selesai")),
  );
  saveLegacyBoothSessions(getLegacyBoothSessions().filter((session) => !(session.code === code && session.status === "unused")));
  sendBoothServerAction("delete", code);
}

let _lastAddedItemId = null;
let _lastAddedItemTime = 0;

function addToCart(id) {
  const now = Date.now();
  if (_lastAddedItemId === id && now - _lastAddedItemTime < 300) return; // Prevent double tap ghosting
  _lastAddedItemId = id;
  _lastAddedItemTime = now;

  const item = getMenu().find((entry) => entry.id === id);
  if (!item) return;
  if (!canAddStaffDrinkItem(id)) {
    toast("Staff Drink hanya untuk 1 item.");
    return;
  }
  const existing = state.cart.find((entry) => entry.id === id);
  if (existing) existing.qty += 1;
  else {
    const { image: _image, ...cartEntry } = item;
    state.cart.push(JSON.parse(JSON.stringify({ ...cartEntry, qty: 1 }))); // Failsafe deep clone tanpa base64 image
  }

  ensurePhotoboothCode(item);

  renderCart();
  syncMenuGridQuantities();

  // Animate the card — "I received your order" pulse.
  requestAnimationFrame(() => {
    const card = els.menuGrid.querySelector(`.menu-card[data-id="${CSS.escape(id)}"]`);
    if (card) {
      card.classList.remove("card-adding");
      void card.offsetWidth; // force reflow to restart animation on rapid taps
      card.classList.add("card-adding");
      card.addEventListener("animationend", () => card.classList.remove("card-adding"), { once: true });
    }
  });
}

async function startOrder(event) {
  event.preventDefault();
  if (state.orderProcessing) return;
  if (isOnlineInvoiceCreateMode()) {
    await printBill({ openInvoiceAfter: true });
    return;
  }
  const isPayingUnpaidOrder = Boolean(state.activeDraftId);
  setOrderProcessing(true, "Mencetak...");
  try {
    if (!state.cart.length) return;
    if (!validateStockForCart()) return;
    if (state.orderType === "staff_drink" && staffDrinkItemCount() !== 1) {
      toast("Staff Drink hanya bisa diproses untuk 1 item.", "error");
      return;
    }
    if (state.orderType === "staff_drink" && await staffDrinkAlreadyUsedToday()) {
      toast(`Jatah kopi gratis untuk ${activeEmployeeName()} hari ini sudah digunakan.`, "warning");
      return;
    }
    const pendingLabelCount = labelItemCount();
    if (pendingLabelCount > 0 && !isLabelPrinterReady()) {
      toast(`Label printer belum tersambung — ${pendingLabelCount} label bisa dicetak ulang dari tab Order.`, "warning");
    }
    if (!ensurePrinterReadyForOrderPrint()) return;
    els.customerName.value = els.orderCustomerName.value.trim();
    els.tableNumber.value = els.orderTableNumber.value.trim();
    const transaction = currentTransaction(false);
    rememberOnlineCustomerPhone(transaction.customer, transaction.customerPhone);
    if (!isOnlineChannel(transaction.channel) && state.payment === "Tunai" && transaction.paid < transaction.grandTotal) {
      toast("Nominal tunai belum cukup. Isi jumlah yang diterima dari pelanggan.", "error");
      if (els.paidAmount) {
        els.paidAmount.setAttribute("aria-invalid", "true");
        els.paidAmount.focus();
        // Reset aria-invalid saat user mulai mengetik
        els.paidAmount.addEventListener("input", () => els.paidAmount.removeAttribute("aria-invalid"), { once: true });
      }
      return;
    }
    // Delight: success-flash hijau pada tombol Bayar & Cetak
    const submitBtn = els.orderModal?.querySelector("button[type='submit']");
    if (submitBtn) {
      submitBtn.classList.add("checkout-success-flash");
      submitBtn.addEventListener("animationend", () => submitBtn.classList.remove("checkout-success-flash"), { once: true });
    }
    closeOrderModal();
    transaction.boothCode = createBoothQueue(transaction);
    clearPendingDelete("transaction", transaction.id);
    const stockChanged = deductStockForTransaction(transaction);
    if (stockChanged) transaction.stockSyncedAt = transaction.createdAt;
    const history = getHistory();
    history.unshift(transaction);
    writeJson(storageKeys.history, history.slice(0, 2000));
    const offlineRecord = {
      ...transaction,
      localId: transaction.id,
      idempotencyKey: state.activeDraftId ? `${transaction.id}-paid` : transaction.id,
      syncStatus: "PENDING_SYNC",
      printStatus: "PRINT_PENDING",
    };
    await saveOfflineTransaction(offlineRecord).catch(() => null);
    
    // Order baru mencetak struk dan label terlebih dahulu tanpa menunggu
    // sinkronisasi cloud agar struk dan laci kasir (RJ11) langsung merespons seketika.
    // Saat bill dari tab Belum Dibayar dilunasi, label sudah dicetak ketika bill
    // dibuat sehingga tidak dicetak otomatis lagi.
    const printed = await printReceipt(transaction, "paid");
    if (!isPayingUnpaidOrder) printCupLabels(transaction).catch(() => null);
    
    transaction.printStatus = printed ? "PRINTED" : "PRINT_FAILED";
    patchLocalHistoryTransaction(transaction.id, { printStatus: transaction.printStatus });
    await updateOfflineTransaction(transaction.localId || transaction.id, { printStatus: transaction.printStatus }).catch(() => null);
    
    state.cart = [];
    state.pendingBoothCode = "";
    els.paidAmount.value = "";
    els.customerName.value = "";
    els.tableNumber.value = "";
    els.boothPackage.value = "classic";
    if (els.orderShift) els.orderShift.value = currentShiftName();
    setOnlineOrderFieldValues({});
    setOrderChannel("Kasir");
    resetOrderAdjustments();
    if (state.activeDraftId) {
      saveOrderDrafts(getOrderDrafts().filter((entry) => entry.id !== state.activeDraftId));
      state.activeDraftId = "";
    }
    renderAll();
    syncPendingTransactions();
    if (stockChanged) syncInventoryToCloud().catch(() => null);
    
    // Setelah checkout order normal → pindah ke tab Order > Diproses
    if (transaction.orderType !== "staff_drink") {
      setActiveView("orders");
      state.orderStatus = "kitchen";
      els.orderStatusTabs?.querySelectorAll("button[data-order-status]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.orderStatus === "kitchen");
      });
      renderOrders();
    }
    
    if (printed) {
      toast(transaction.boothCode ? `Checkout selesai. Kode photobooth: ${transaction.boothCode}` : "Checkout selesai. Segera buat pesanan! ☕", "success");
    } else {
      toast(transaction.boothCode ? `Checkout tersimpan. Kode: ${transaction.boothCode}. Sambungkan printer → tab Order untuk cetak ulang.` : "Checkout tersimpan. Sambungkan printer → tab Order untuk cetak ulang.", "warning");
    }
    completeDeferredShiftLogout();
  } catch (err) {
    // Error tak terduga saat proses checkout — jangan biarkan kasir bingung
    console.error("startOrder error:", err);
    toast("Terjadi kesalahan saat memproses order. Coba lagi atau hubungi Owner.", "error");
  } finally {
    setOrderProcessing(false);
  }
}

let _lastChangeQtyId = null;
let _lastChangeQtyTime = 0;

function changeQty(id, delta) {
  const now = Date.now();
  if (_lastChangeQtyId === id && now - _lastChangeQtyTime < 200) return;
  _lastChangeQtyId = id;
  _lastChangeQtyTime = now;

  const item = state.cart.find((entry) => entry.id === id);
  if (!item) return;
  if (state.orderType === "staff_drink" && delta > 0) {
    toast("Staff Drink hanya untuk 1 item.");
    return;
  }
  const currentQty = Math.max(0, Math.round(Number(item.qty || 0)));
  const nextQty = currentQty + Math.round(Number(delta || 0));
  if (nextQty <= 0) {
    state.cart = state.cart.filter((entry) => entry.id !== id);
  } else {
    item.qty = nextQty;
  }
  syncPhotoboothCodeFromCart();
  renderCart();
  syncMenuGridQuantities();
}

function syncQuickCashActiveState() {
  if (!els.quickCashRow) return;
  const paid = parseRupiah(els.paidAmount?.value || "");
  const grandTotal = totals().grandTotal;
  els.quickCashRow.querySelectorAll(".quick-cash-btn").forEach((btn) => {
    const target = btn.dataset.quickCash;
    const isActive = target === "exact" ? (paid > 0 && paid === grandTotal) : (paid > 0 && paid === Number(target));
    btn.classList.toggle("active", isActive);
  });
}

function updateChange() {
  const paid = parseRupiah(els.paidAmount.value);
  els.changeDue.textContent = money(Math.max(0, paid - totals().grandTotal));
  syncQuickCashActiveState();
}

function setOrderChannel(channel = "Kasir") {
  state.orderChannel = channel;
  els.orderChannels?.querySelectorAll("button[data-channel]").forEach((button) => {
    button.classList.toggle("active", button.dataset.channel === channel);
  });
  if (els.orderModal?.getAttribute("aria-hidden") === "false" && !state.activeDraftId) {
    els.orderTableNumber.value = nextDailyOrderCode(new Date(), state.orderChannel);
  }
  if (isOnlineChannel(channel)) {
    state.payment = channel;
    if (els.paidAmount) els.paidAmount.value = totals().grandTotal;
  } else if (isOnlineChannel(state.payment)) {
    state.payment = "Tunai";
    if (els.paidAmount) els.paidAmount.value = "";
  }
  syncOnlineOrderFields();
  syncOrderTypeUi();
}

function currentTransaction(draft = false) {
  const total = totals();
  const transactionItems = mergeLineItems(state.cart);
  
  // PARANOID FAILSAFE: Force mathematically correct grandTotal based purely on what is saved
  let checkedTotal = 0;
  transactionItems.forEach(i => { checkedTotal += Number(i.price || 0) * Number(i.qty || 0) });
  if (total.subtotal !== checkedTotal && state.orderType !== "staff_drink") {
    total.subtotal = checkedTotal;
    total.originalTotal = checkedTotal;
    total.grandTotal = Math.max(0, checkedTotal - total.discountTotal);
  }

  const staffDrink = !draft && state.orderType === "staff_drink";
  const onlineChannel = !staffDrink && isOnlineChannel(state.orderChannel);
  const payment = staffDrink ? "Staff Drink" : onlineChannel ? state.orderChannel : state.payment;
  const paid = staffDrink ? 0 : onlineChannel ? total.grandTotal : parseRupiah(els.paidAmount.value);
  const now = new Date();
  const existingDraft = state.activeDraftId ? getOrderDrafts().find((entry) => entry.id === state.activeDraftId) : null;
  const displayedOrderCode = els.orderTableNumber.value.trim() || existingDraft?.orderCode || nextDailyOrderCode(now, state.orderChannel);
  const generatedId = state.activeDraftId || uniqueTransactionId(displayedOrderCode);
  const selectedShift = normalizeShift(els.orderShift?.value || existingDraft?.shift || currentShiftName(now));
  const orderType = staffDrink ? "staff_drink" : "normal";
  const voucher = orderType === "normal" ? appliedVoucher() : null;
  const discountAllowed = Boolean(voucher);
  return {
    id: generatedId,
    updatedAt: now.toISOString(),
    orderCode: displayedOrderCode,
    createdAt: existingDraft?.createdAt || now.toISOString(),
    customer: els.customerName.value.trim() || "Teman Migi",
    table: els.tableNumber.value.trim() || displayedOrderCode,
    shift: selectedShift,
    channel: state.orderChannel || "Kasir",
    status: draft ? "unpaid" : "paid",
    kitchenStatus: draft ? "" : (staffDrink ? "done" : "pending"),
    kitchenCompletedAt: staffDrink ? new Date().toISOString() : "",
    employee: activeEmployeeName(),
    employeeId: activeEmployeeId(),
    dutyRole: currentDutyRole(),
    orderType,
    serviceType: staffDrink ? "dine_in" : (state.serviceType || "dine_in"),
    isStaffDrink: staffDrink,
    staffDrinkDate: staffDrink ? dateKey(now) : "",
    discountVoucherId: discountAllowed ? voucher.id : "",
    discountCode: discountAllowed ? voucher.code : "",
    discountType: discountAllowed ? voucher.type : undefined,
    discountValue: discountAllowed ? Number(voucher.value || 0) : 0,
    discountTotal: discountAllowed ? total.discountTotal : 0,
    discountNote: discountAllowed ? state.discountNote : "",
    originalTotal: total.originalTotal,
    payment,
    printWifiQr: !draft && Boolean(els.checkoutWifiReceipt?.checked) && canPrintWifiReceipt(),
    boothPackage: hasPhotoboothCart() ? els.boothPackage.value : "none",
    boothPrintQuantity: photoboothOrderQty(),
    ...onlineOrderDetails(existingDraft),
    boothCode: "",
    sendToBooth: hasPhotoboothCart(),
    paid,
    change: onlineChannel ? 0 : Math.max(0, paid - total.grandTotal),
    items: transactionItems.map(({ id, name, category, price, qty, notes, printLabel, isCustomOrder, customStockUsage }) => ({
      id,
      name,
      category,
      price,
      qty,
      ...(notes ? { notes } : {}),
      ...(typeof printLabel === "boolean" ? { printLabel } : {}),
      ...(isCustomOrder ? { isCustomOrder: true } : {}),
      ...(customStockUsage ? { customStockUsage } : {}),
    })),
    // Snapshot penggunaan bahan baku saat transaksi — agar laporan tetap akurat
    // meski resep/menu kemudian dihapus. Hanya disimpan untuk transaksi paid (bukan draft/bill).
    ...(!draft ? { ingredientUsage: requiredIngredientsForItems(transactionItems, staffDrink ? "dine_in" : (state.serviceType || "dine_in")) } : {}),
    ...total,
  };
}

function requiredIngredientsForItems(items = [], serviceType = state.serviceType) {
  const recipes = getRecipes();
  const servType = serviceType || "dine_in";
  return (Array.isArray(items) ? items : []).reduce((required, item) => {
    if (!item) return required;
    (recipes[item.id] || []).forEach((recipe) => {
      const recipeType = recipe.type || "all";
      if (recipeType === "all" || recipeType === servType) {
        required[recipe.ingredientId] = (required[recipe.ingredientId] || 0) + Number(recipe.qty || 0) * Number(item.qty || 0);
      }
    });
    (item.customStockUsage || []).forEach((usage) => {
      if (!usage.ingredientId) return;
      required[usage.ingredientId] = (required[usage.ingredientId] || 0) + Number(usage.qty || 0) * Number(item.qty || 0);
    });
    return required;
  }, {});
}

function ingredientUsageFromHistory(history = []) {
  const inventory = getInventory();
  const usage = history
    .filter(isPaidTransaction)
    .reduce((required, entry) => {
      // Prioritaskan snapshot yang tersimpan di transaksi (untuk transaksi baru)
      // agar laporan tetap akurat meski resep/menu sudah dihapus sejak itu.
      if (entry.ingredientUsage && typeof entry.ingredientUsage === "object" && !Array.isArray(entry.ingredientUsage)) {
        Object.entries(entry.ingredientUsage).forEach(([ingredientId, qty]) => {
          required[ingredientId] = (required[ingredientId] || 0) + Number(qty || 0);
        });
        return required;
      }
      // Fallback: kalkulasi dari resep aktif (untuk transaksi lama tanpa snapshot)
      const items = Array.isArray(entry.items) ? entry.items : [];
      const itemRequired = requiredIngredientsForItems(items, entry.serviceType);
      Object.entries(itemRequired).forEach(([ingredientId, qty]) => {
        required[ingredientId] = (required[ingredientId] || 0) + Number(qty || 0);
      });
      return required;
    }, {});

  return Object.entries(usage)
    .map(([ingredientId, qty]) => {
      const record = inventory[ingredientId] || {};
      return {
        id: ingredientId,
        name: record.name || ingredientId,
        category: record.category || "Lainnya",
        unit: record.unit || "",
        qty,
      };
    })
    .sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "id-ID"));
}

function validateStockForCart() {
  const inventory = getInventory();
  const required = requiredIngredientsForItems(state.cart);
  const missing = Object.entries(required).find(([ingredientId, qty]) => Number(inventory[ingredientId]?.stock || 0) < qty);
  if (!missing) return true;
  const [ingredientId, qty] = missing;
  const ingredient = inventory[ingredientId];
  toast(`Stok bahan ${ingredient?.name || "baku"} tidak cukup. Butuh ${qty.toLocaleString("id-ID")} ${ingredient?.unit || ""}, tersedia ${Number(ingredient?.stock || 0).toLocaleString("id-ID")}.`);
  return false;
}

function deductStockForTransaction(transaction) {
  const inventory = getInventory();
  const required = requiredIngredientsForItems(transaction.items, transaction.serviceType);
  let changed = false;
  Object.entries(required).forEach(([ingredientId, qty]) => {
    if (!inventory[ingredientId]) return;
    inventory[ingredientId].stock = Math.max(0, Number(inventory[ingredientId].stock || 0) - qty);
    inventory[ingredientId].updatedAt = transaction.createdAt;
    changed = true;
  });
  if (changed) saveLocalInventoryChange(inventory);
  return changed;
}

function stockDeltaByIngredient(oldItems = [], newItems = [], serviceType = state.serviceType) {
  const oldRequired = requiredIngredientsForItems(oldItems, serviceType);
  const newRequired = requiredIngredientsForItems(newItems, serviceType);
  const ids = new Set([...Object.keys(oldRequired), ...Object.keys(newRequired)]);
  return [...ids].reduce((delta, id) => {
    const diff = Number(newRequired[id] || 0) - Number(oldRequired[id] || 0);
    if (diff) delta[id] = diff;
    return delta;
  }, {});
}

function applyStockDeltaForEdit(oldItems = [], newItems = [], timestamp = new Date().toISOString(), serviceType = state.serviceType) {
  const delta = stockDeltaByIngredient(oldItems, newItems, serviceType);
  const entries = Object.entries(delta);
  if (!entries.length) return { changed: false };
  const inventory = getInventory();
  const missing = entries.find(([ingredientId, qty]) => qty > 0 && Number(inventory[ingredientId]?.stock || 0) < qty);
  if (missing) {
    const [ingredientId, qty] = missing;
    const ingredient = inventory[ingredientId] || {};
    return {
      changed: false,
      error: `Stok ${ingredient.name || "bahan"} tidak cukup untuk koreksi. Butuh tambahan ${Number(qty).toLocaleString("id-ID")} ${ingredient.unit || ""}.`,
    };
  }
  entries.forEach(([ingredientId, qty]) => {
    if (!inventory[ingredientId]) return;
    inventory[ingredientId].stock = Math.max(0, Number(inventory[ingredientId].stock || 0) - Number(qty || 0));
    inventory[ingredientId].updatedAt = timestamp;
  });
  saveLocalInventoryChange(inventory);
  return { changed: true };
}

async function syncTodayStockFromSales() {
  if (!isOwner()) {
    toast("Sinkron stok hanya untuk Owner.");
    return;
  }
  const today = dateKey();
  const history = getHistory();
  const inventory = getInventory();
  const syncedAt = new Date().toISOString();
  let transactionCount = 0;
  let ingredientCount = 0;
  let skippedNoRecipe = 0;
  let stockChanged = false;

  history.forEach((transaction) => {
    if (dateKey(transaction.createdAt) !== today) return;
    if (transaction.status && transaction.status !== "paid") return;
    if (transaction.stockSyncedAt) return;

    const required = requiredIngredientsForItems(transaction.items || [], transaction.serviceType);
    const entries = Object.entries(required).filter(([ingredientId, qty]) => inventory[ingredientId] && Number(qty || 0) > 0);
    if (!entries.length) {
      skippedNoRecipe += 1;
      return;
    }

    entries.forEach(([ingredientId, qty]) => {
      inventory[ingredientId].stock = Math.max(0, Number(inventory[ingredientId].stock || 0) - Number(qty || 0));
      inventory[ingredientId].updatedAt = syncedAt;
      ingredientCount += 1;
      stockChanged = true;
    });
    transaction.stockSyncedAt = syncedAt;
    transactionCount += 1;
  });

  if (!transactionCount) {
    toast(skippedNoRecipe ? "Tidak ada transaksi bersisa dengan resep bahan." : "Stok hari ini sudah sinkron.");
    return;
  }

  saveLocalInventoryChange(inventory);
  writeJson(storageKeys.history, history);
  renderAll();
  await Promise.allSettled([syncInventoryToCloud(), syncHistoryToCloud()]);
  toast(`Stok disinkronkan dari ${transactionCount} transaksi (${ingredientCount} bahan).`);
  if (!stockChanged) toast("Tidak ada stok berubah.");
}

function groupedReceiptItems(items = []) {
  const groups = new Map();
  mergeLineItems(items).forEach((item) => {
    const category = item.category || "Lainnya";
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(item);
  });
  const preferred = ["Kopi", "Manual Brew", "Non Kopi", "Snack", "Photobooth", "Lainnya"];
  return [...groups.entries()].sort(([a], [b]) => {
    const ai = preferred.includes(a) ? preferred.indexOf(a) : preferred.indexOf("Lainnya");
    const bi = preferred.includes(b) ? preferred.indexOf(b) : preferred.indexOf("Lainnya");
    return ai - bi || a.localeCompare(b);
  });
}

function receiptHtml(transaction, kind = "paid") {
  const rawDisplayCode = receiptDisplayCode(transaction, kind);
  const rawTableLabel = receiptTableLabel(transaction, rawDisplayCode);
  const displayCode = escapeHtml(rawDisplayCode);
  const tableLabel = escapeHtml(rawTableLabel);
  const paymentMethod = escapeHtml(transactionPaymentMethod(transaction));
  const paidAmount = isOnlineChannel(transaction.channel) ? Number(transaction.grandTotal || 0) : Number(transaction.paid || 0);
  const itemLines = groupedReceiptItems(transaction.items)
    .map(([category, items]) => `
      <p class="receipt-category">${escapeHtml(category)}</p>
      ${items
        .map(
          (item) => `
            <div class="receipt-line">
              <span class="receipt-item-name">${escapeHtml(item.qty)}x ${escapeHtml(item.name)}</span>
              ${kind === "bill" ? "" : `<span class="receipt-item-price">${money(item.price * item.qty)}</span>`}
            </div>
          `,
        )
        .join("")}
    `)
    .join("");
  const staffDrink = isStaffDrinkTransaction(transaction);
  const discountLine = !staffDrink && Number(transaction.discountTotal || 0) > 0
    ? `<div class="receipt-line"><span>Diskon${transaction.discountNote ? ` (${escapeHtml(transaction.discountNote)})` : ""}</span><span>-${money(transaction.discountTotal)}</span></div>`
    : "";
  const totalsBlock = kind === "bill"
    ? ""
    : `
    <div class="receipt-rule"></div>
    ${staffDrink ? `<div class="receipt-line"><span>Harga asli</span><span>${money(transaction.originalTotal || transaction.subtotal || 0)}</span></div>` : discountLine}
    <div class="receipt-total"><span>Total</span><span>${money(transaction.grandTotal)}</span></div>
    <div class="receipt-line"><span>${paymentMethod}</span><span>${money(paidAmount)}</span></div>
    <div class="receipt-line"><span>Kembali</span><span>${money(transaction.change)}</span></div>
    ${staffDrink ? `<p>Catatan: Jatah 1 kopi per hari</p>` : ""}
    `;

  const serviceTypeLabel = transaction.serviceType === "mixed"
    ? "Dine In / Take Away"
    : transaction.serviceType === "take_away"
      ? "Take Away (Bungkus)"
      : "Dine In (Makan Sini)";
  const batchCodesLine = Array.isArray(transaction.batchOrderCodes) && transaction.batchOrderCodes.length
    ? `<p>Gabungan: ${escapeHtml(transaction.batchOrderCodes.join(", "))}</p>`
    : "";

  return `
    <img class="receipt-logo" src="/assets/logo-migi.png" alt="Logo Kopi Migi" />
    <h2>Kopi Migi</h2>
    ${kind === "bill" ? "" : staffDrink ? "<p>STAFF DRINK / JATAH CREW</p>" : transaction.isBatchSummary ? "<p>LUNAS (GABUNGAN)</p>" : "<p>LUNAS</p>"}
    <p>Kode: ${displayCode}</p>
    ${batchCodesLine}
    <p>${escapeHtml(new Date(transaction.createdAt).toLocaleString("id-ID"))}</p>
    <p>Kasir: ${escapeHtml(transactionEmployeeDisplay(transaction))} (${escapeHtml(transactionShift(transaction))})</p>
    <p>Channel: ${escapeHtml(transaction.channel || "Kasir")}</p>
    ${!staffDrink ? `<p>Penyajian: ${serviceTypeLabel}</p>` : ""}
    <p>Customer: ${escapeHtml(transaction.customer)}</p>
    <p>Nomor: ${tableLabel}</p>
    <div class="receipt-rule"></div>
    ${itemLines}
    ${totalsBlock}
    ${transaction.boothPackage !== "none" ? `<div class="receipt-rule"></div><p>Photobooth: ${escapeHtml(transaction.boothPackage)}</p><p>Kode: ${escapeHtml(transaction.boothCode || "-")}</p>` : ""}
    <div class="receipt-rule"></div>
    <p class="receipt-thanks">Terima kasih sudah mampir ke Kopi Migi. Ditunggu kembali ya!</p>
    <p class="receipt-cta">Semoga harimu menyenangkan :)</p>
  `;
}

async function printReceipt(transaction, kind = "paid") {
  els.receiptPaper.innerHTML = receiptHtml(transaction, kind);
  if (state.printerCharacteristic) {
    return printThermalReceipt(transaction, kind);
  }
  // Fallback ke sistem cetak bawaan browser/sistem jika printer termal BLE tidak tersambung
  window.print();
  return true;
}

function receiptText(transaction, kind = "paid", { includeFooter = true } = {}) {
  const width = els.printerPaperSize.value === "80mm" ? 42 : 32;
  const staffDrink = isStaffDrinkTransaction(transaction);
  const displayCode = receiptDisplayCode(transaction, kind);
  const tableLabel = receiptTableLabel(transaction, displayCode);
  const paymentMethod = transactionPaymentMethod(transaction);
  const paidAmount = isOnlineChannel(transaction.channel) ? Number(transaction.grandTotal || 0) : Number(transaction.paid || 0);
  const line = "-".repeat(width);
  const right = (label, value) => `${label}${String(value).padStart(Math.max(1, width - label.length), " ")}`;
  const itemLine = (label, value) => {
    const price = String(value);
    const maxLabel = Math.max(8, width - price.length - 1);
    const cleanLabel = String(label).length > maxLabel ? `${String(label).slice(0, maxLabel - 1)}.` : String(label);
    return `${cleanLabel}${price.padStart(Math.max(1, width - cleanLabel.length), " ")}`;
  };
  const center = (text) => {
    const clean = String(text);
    const left = Math.max(0, Math.floor((width - clean.length) / 2));
    return `${" ".repeat(left)}${clean}`;
  };

  const serviceTypeLabel = transaction.serviceType === "mixed"
    ? "Dine In / Take Away"
    : transaction.serviceType === "take_away"
      ? "Take Away (Bungkus)"
      : "Dine In (Makan Sini)";
  const rows = [
    center("Kopi Migi"),
    ...(kind === "bill" ? [] : [center(staffDrink ? "STAFF DRINK" : transaction.isBatchSummary ? "STRUK GABUNGAN" : "STRUK LUNAS")]),
    line,
    `Kode: ${displayCode}`,
    ...(Array.isArray(transaction.batchOrderCodes) && transaction.batchOrderCodes.length ? [`Order: ${transaction.batchOrderCodes.join(", ")}`] : []),
    new Date(transaction.createdAt).toLocaleString("id-ID"),
    `Kasir: ${transactionEmployeeDisplay(transaction)} (${transactionShift(transaction)})`,
    `Channel: ${transaction.channel || "Kasir"}`,
    ...(!staffDrink ? [`Penyajian: ${serviceTypeLabel}`] : []),
    `Customer: ${transaction.customer}`,
    `Nomor: ${tableLabel}`,
    line,
  ];

  groupedReceiptItems(transaction.items).forEach(([category, items]) => {
    rows.push(`[${category}]`);
    items.forEach((item) => {
      const label = `${item.qty}x ${item.name}`;
      if (kind === "bill") rows.push(label);
      else rows.push(itemLine(label, money(item.price * item.qty)));
    });
  });

  if (kind !== "bill") {
    rows.push(line);
    if (staffDrink) rows.push(right("Harga asli", money(transaction.originalTotal || transaction.subtotal || 0)));
    if (!staffDrink && Number(transaction.discountTotal || 0) > 0) {
      rows.push(right("Diskon", `-${money(transaction.discountTotal)}`));
      if (transaction.discountNote) rows.push(`Note: ${transaction.discountNote}`);
    }
    rows.push(right("TOTAL", money(transaction.grandTotal)));
    rows.push(right(paymentMethod, money(paidAmount)));
    rows.push(right("Kembali", money(transaction.change)));
    if (staffDrink) rows.push("Jatah 1 kopi per hari");
  }
  if (transaction.boothCode) {
    rows.push(line);
    rows.push(`Photobooth: ${transaction.boothPackage}`);
    rows.push(`Kode akses: ${transaction.boothCode}`);
  }
  rows.push(line);
  if (includeFooter) {
    rows.push(center("Terima kasih sudah mampir."));
    rows.push(center("Ditunggu kembali di Kopi Migi :)"));
  }
  return `${rows.join("\n")}${includeFooter ? "\n\n\n" : "\n"}`;
}

function encodeEscPos(text) {
  const encoder = new TextEncoder();
  const init = [0x1b, 0x40, 0x1b, 0x61, 0x00];
  const body = [...encoder.encode(text)];
  const feedBeforeCut = [0x1b, 0x64, 0x04];
  const cut = [0x1d, 0x56, 0x42, 0x00];
  return new Uint8Array([...init, ...body, ...feedBeforeCut, ...cut]);
}

let _cachedReceiptLogoImage = null;
const _cachedReceiptLogoRaster = new Map();

// Kompensasi tinggi logo tetap (bukan pilihan user): dot printer thermal Bluetooth
// umumnya sedikit lebih pendek secara vertikal, 1.35x membuat logo tampil proporsional.
const RECEIPT_LOGO_HEIGHT_SCALE = 1.35;

function getReceiptLogoScale() {
  return RECEIPT_LOGO_HEIGHT_SCALE;
}

function getCashDrawerMode() {
  return els.printerCashDrawerMode?.value || localStorage.getItem("kasir-migi-printer-cash-drawer") || "cash";
}

function isCashTransaction(transaction = {}) {
  if (isStaffDrinkTransaction(transaction) || isOnlineChannel(transaction.channel)) return false;
  if (transaction.paymentBreakdown && typeof transaction.paymentBreakdown === "object" && !Array.isArray(transaction.paymentBreakdown)) {
    return Number(transaction.paymentBreakdown.Tunai || 0) > 0;
  }
  const method = String(transactionPaymentMethod(transaction) || "").trim().toLowerCase();
  return method === "tunai" || method === "cash";
}

function shouldOpenCashDrawer(transaction = {}, kind = "paid") {
  if (kind !== "paid") return false;
  if (isStaffDrinkTransaction(transaction)) return false;
  const mode = getCashDrawerMode();
  if (mode === "off") return false;
  if (mode === "all_paid") return true;
  return isCashTransaction(transaction);
}

function escPosCashDrawerBytes() {
  // ESC p m t1 t2 (0x1b 0x70 m t1 t2)
  // Kirim pulsa ke Pin 2 (m=0x00) dan Pin 5 (m=0x01) dengan durasi ON 50ms (0x19) & OFF 240ms (0x78)
  // agar laci kasir RJ11 langsung terbuka baik menggunakan konfigurasi kabel Pin 2 maupun Pin 5.
  return [
    0x1b, 0x70, 0x00, 0x19, 0x78,
    0x1b, 0x70, 0x01, 0x19, 0x78,
  ];
}

async function escPosLogoBytes() {
  const paperSize = els.printerPaperSize?.value || localStorage.getItem("kasir-migi-printer-paper-size") || "58mm";
  const heightScale = getReceiptLogoScale();
  const cacheKey = `${paperSize}:${heightScale}`;
  if (_cachedReceiptLogoRaster.has(cacheKey)) {
    return _cachedReceiptLogoRaster.get(cacheKey);
  }

  if (!_cachedReceiptLogoImage) {
    _cachedReceiptLogoImage = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Logo PNG tidak bisa dibaca browser."));
      img.src = "assets/logo-migi-print.png";
    });
  }
  const image = _cachedReceiptLogoImage;

  const targetWidth = paperSize === "80mm" ? 128 : 96;
  const ratio = image.height / image.width;
  const width = Math.ceil(targetWidth / 8) * 8;
  // Kompensasi proporsi tinggi vertikal agar logo tidak gepeng pada printer thermal adaptor
  const height = Math.max(1, Math.round(width * ratio * heightScale));
  const widthBytes = Math.ceil(width / 8);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#faf8ff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  const pixels = ctx.getImageData(0, 0, width, height).data;
  const raster = [];
  for (let y = 0; y < height; y += 1) {
    for (let xByte = 0; xByte < widthBytes; xByte += 1) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit += 1) {
        const x = xByte * 8 + bit;
        if (x >= width) continue;
        const index = (y * width + x) * 4;
        const alpha = pixels[index + 3];
        const luminance = 0.299 * pixels[index] + 0.587 * pixels[index + 1] + 0.114 * pixels[index + 2];
        if (alpha > 24 && luminance < 170) byte |= 0x80 >> bit;
      }
      raster.push(byte);
    }
  }

  const xL = widthBytes & 0xff;
  const xH = (widthBytes >> 8) & 0xff;
  const yL = height & 0xff;
  const yH = (height >> 8) & 0xff;

  const result = [
    0x1b, 0x61, 0x01,
    0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH,
    ...raster,
    0x0a,
    0x1b, 0x32,
    0x1b, 0x61, 0x00,
  ];
  _cachedReceiptLogoRaster.set(cacheKey, result);
  return result;
}

async function escPosLabelLogoBytes() {
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Logo stiker tidak terbaca."));
      img.src = "/assets/logo-migi-print.png";
    });

    const targetWidth = 48; // Lebar logo mini (6mm) agar muat di stiker 2cm
    const ratio = image.height / image.width;
    const width = Math.ceil(targetWidth / 8) * 8;
    const height = Math.max(1, Math.round(width * ratio));
    const widthBytes = Math.ceil(width / 8);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#faf8ff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    const pixels = ctx.getImageData(0, 0, width, height).data;
    const raster = [];
    for (let y = 0; y < height; y += 1) {
      for (let xByte = 0; xByte < widthBytes; xByte += 1) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit += 1) {
          const x = xByte * 8 + bit;
          if (x >= width) continue;
          const index = (y * width + x) * 4;
          const alpha = pixels[index + 3];
          const luminance = 0.299 * pixels[index] + 0.587 * pixels[index + 1] + 0.114 * pixels[index + 2];
          if (alpha > 24 && luminance < 170) byte |= 0x80 >> bit;
        }
        raster.push(byte);
      }
    }

    const xL = widthBytes & 0xff;
    const xH = (widthBytes >> 8) & 0xff;
    const yL = height & 0xff;
    const yH = (height >> 8) & 0xff;

    return [
      0x1b, 0x61, 0x01, // Center
      0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH,
      ...raster,
      0x0a, // Line feed
      0x1b, 0x61, 0x00, // Left align kembali
    ];
  } catch (err) {
    console.warn("Logo stiker tidak dimuat:", err);
    return []; // Return empty array if logo fails to load (fallback to text-only stiker)
  }
}

function escapeWifiQrValue(value = "") {
  // Spesifikasi WIFI: wajib meng-escape \ ; , " dan : agar kamera HP tidak salah baca.
  return String(value).replace(/([\\;,":])/g, "\\$1");
}

function wifiQrPayload(transaction = {}) {
  const settings = getWifiReceiptSettings();
  if (transaction.printWifiQr !== true) return "";
  if (!settings.ssid || !settings.password) return "";
  return `WIFI:T:${settings.security};S:${escapeWifiQrValue(settings.ssid)};P:${escapeWifiQrValue(settings.password)};;`;
}

// QR dirender sendiri menjadi bitmap (GS v 0) — jalur yang sama dengan logo.
// Perintah QR bawaan printer (GS ( k) tidak didukung konsisten oleh printer
// Bluetooth murah dan mudah gagal bila paketnya terpotong saat dikirim via BLE.
function escPosWifiQrRasterBytes(payload) {
  if (typeof qrcode !== "function") return null;
  const qr = qrcode(0, "M");
  if (qrcode.stringToBytesFuncs?.["UTF-8"]) qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
  qr.addData(payload, "Byte");
  qr.make();

  const moduleCount = qr.getModuleCount();
  const quietZone = 4;
  const totalModules = moduleCount + quietZone * 2;
  const paperSize = els.printerPaperSize?.value || localStorage.getItem("kasir-migi-printer-paper-size") || "58mm";
  const targetDots = paperSize === "80mm" ? 320 : 240;
  const cell = Math.max(3, Math.floor(targetDots / totalModules));
  const height = totalModules * cell;
  const widthBytes = Math.ceil(height / 8);

  const raster = new Array(widthBytes * height).fill(0);
  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (!qr.isDark(row, col)) continue;
      const x0 = (col + quietZone) * cell;
      const y0 = (row + quietZone) * cell;
      for (let dy = 0; dy < cell; dy += 1) {
        const rowOffset = (y0 + dy) * widthBytes;
        for (let dx = 0; dx < cell; dx += 1) {
          const x = x0 + dx;
          raster[rowOffset + (x >> 3)] |= 0x80 >> (x & 7);
        }
      }
    }
  }

  return [
    0x1d, 0x76, 0x30, 0x00,
    widthBytes & 0xff, (widthBytes >> 8) & 0xff,
    height & 0xff, (height >> 8) & 0xff,
    ...raster,
    0x0a,
  ];
}

function escPosNativeWifiQrBytes(payload) {
  const data = [...new TextEncoder().encode(payload)];
  const storeLength = data.length + 3;
  const pL = storeLength & 0xff;
  const pH = (storeLength >> 8) & 0xff;
  return [
    0x1d, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00,
    0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, 0x06,
    0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31,
    0x1d, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30, ...data,
    0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30,
    0x0a,
  ];
}

function escPosWifiQrBytes(payload) {
  const encoder = new TextEncoder();
  let qrBlock = null;
  try {
    qrBlock = escPosWifiQrRasterBytes(payload);
  } catch (error) {
    console.warn("QR WiFi bitmap gagal dibuat, pakai perintah QR printer:", error);
  }
  return [
    0x1b, 0x61, 0x01,
    ...encoder.encode("Scan untuk terhubung WiFi\n"),
    ...(qrBlock || escPosNativeWifiQrBytes(payload)),
    ...encoder.encode("Terima kasih sudah mampir.\nDitunggu kembali di Kopi Migi :)\n"),
    0x1b, 0x61, 0x00,
  ];
}

async function encodeEscPosReceipt(transaction, kind) {
  const encoder = new TextEncoder();
  const init = [0x1b, 0x40];
  const drawerBlock = shouldOpenCashDrawer(transaction, kind) ? escPosCashDrawerBytes() : [];
  const wifiPayload = kind === "paid" ? wifiQrPayload(transaction) : "";
  const body = [...encoder.encode(receiptText(transaction, kind, { includeFooter: !wifiPayload }))];
  const wifiBlock = wifiPayload ? escPosWifiQrBytes(wifiPayload) : [];
  const feedBeforeCut = [0x1b, 0x64, 0x04];
  const cut = [0x1d, 0x56, 0x42, 0x00];
  try {
    return new Uint8Array([...init, ...drawerBlock, ...(await escPosLogoBytes()), ...body, ...wifiBlock, ...feedBeforeCut, ...cut]);
  } catch {
    return new Uint8Array([...init, ...drawerBlock, ...body, ...wifiBlock, ...feedBeforeCut, ...cut]);
  }
}

async function writePrinterChunks(
  bytes,
  characteristic = state.printerCharacteristic,
  chunkDelayMs = 18,
  preferResponse = false,
  { burstEvery = 0, burstPauseMs = 0, chunkSize = 20 } = {},
) {
  if (!characteristic) return;
  // Default 20 byte untuk label printer (GS FF gap sensor), namun izinkan chunk
  // lebih besar (mis. 128 byte) pada printer struk adaptor listrik dengan fallback otomatis ke 20 byte.
  let safeChunkSize = Math.max(8, Math.min(240, Number(chunkSize || 20)));
  const canWriteWithResponse = characteristic.properties.write;
  const canWriteWithoutResponse = characteristic.properties.writeWithoutResponse;
  for (let index = 0; index < bytes.length; index += safeChunkSize) {
    const chunk = bytes.slice(index, index + safeChunkSize);
    try {
      if (preferResponse && canWriteWithResponse) {
        await characteristic.writeValueWithResponse(chunk);
      } else if (canWriteWithoutResponse) {
        await characteristic.writeValueWithoutResponse(chunk);
      } else if (canWriteWithResponse) {
        await characteristic.writeValueWithResponse(chunk);
      } else {
        throw new Error("Characteristic printer tidak mendukung write.");
      }
    } catch (err) {
      if (safeChunkSize > 20) {
        safeChunkSize = 20;
        index -= safeChunkSize;
        continue;
      }
      throw err;
    }
    const effectiveDelay = chunkDelayMs;
    if (effectiveDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, effectiveDelay));
    }
    const chunkNumber = Math.floor(index / safeChunkSize) + 1;
    if (burstEvery > 0 && burstPauseMs > 0 && chunkNumber % burstEvery === 0) {
      await new Promise((resolve) => setTimeout(resolve, burstPauseMs));
    }
  }
}

async function writeReceiptPrinterChunks(bytes, characteristic = state.printerCharacteristic) {
  if (!characteristic) return;
  const supportsAck = Boolean(characteristic.properties?.write);
  // Printer struk dengan adaptor listrik memiliki buffer lebih besar & motor stepper cepat.
  // Mengirim chunk besar (128B ACK / 64B non-ACK) tanpa jeda 80ms di tengah bitmap GS v 0
  // mencegah motor stepper tersendat yang menyebabkan logo menjadi gepeng & cetak lambat.
  await writePrinterChunks(
    bytes,
    characteristic,
    supportsAck ? 2 : 8,
    supportsAck,
    {
      chunkSize: supportsAck ? 128 : 64,
      burstEvery: supportsAck ? 0 : 16,
      burstPauseMs: supportsAck ? 0 : 25,
    },
  );
}

async function writeLabelPrinterChunks(bytes) {
  const characteristic = state.labelPrinterCharacteristic;
  if (!characteristic || !isLabelPrinterReady()) {
    throw new Error("Koneksi label printer tidak siap.");
  }

  // Reset parser sebagai paket tersendiri, lalu beri waktu firmware masuk ke
  // mode ESC/POS sebelum header raster dikirim.
  await writePrinterChunks(
    new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x00]),
    characteristic,
    20,
    true,
  );
  const hasWriteResponse = Boolean(characteristic.properties.write);
  await new Promise((resolve) => setTimeout(resolve, hasWriteResponse ? 80 : 200));

  // Header GS v 0 sepanjang 13 byte dikirim terpisah agar parser sudah
  // mengunci ukuran raster sebelum aliran piksel dimulai.
  const rasterHeaderLength = (
    bytes.length >= 13 &&
    bytes[0] === 0x1b &&
    bytes[1] === 0x40 &&
    bytes[5] === 0x1d &&
    bytes[6] === 0x76 &&
    bytes[7] === 0x30
  ) ? 13 : 0;
  if (rasterHeaderLength) {
    await writePrinterChunks(
      bytes.slice(0, rasterHeaderLength),
      characteristic,
      hasWriteResponse ? 20 : 50,
      true,
      { chunkSize: hasWriteResponse ? 20 : 13 },
    );
    await new Promise((resolve) => setTimeout(resolve, hasWriteResponse ? 30 : 100));
  }

  // Pacing BLE teroptimasi (2ms dengan ACK GATT, 20 byte per chunk) yang terbukti
  // cepat sekaligus menjaga urutan byte utuh sampai perintah gap feed (0x1d 0x0c).
  const transportDelayMs = hasWriteResponse ? 2 : 20;
  const burstEvery = hasWriteResponse ? 30 : 12;
  const burstPauseMs = hasWriteResponse ? 15 : 100;
  await writePrinterChunks(
    rasterHeaderLength ? bytes.slice(rasterHeaderLength) : bytes,
    characteristic,
    transportDelayMs,
    true,
    {
      burstEvery,
      burstPauseMs,
      chunkSize: hasWriteResponse ? 20 : 16,
    },
  );
  await new Promise((resolve) => setTimeout(resolve, hasWriteResponse ? 40 : 150));
}

function enqueueLabelPrint(task) {
  const job = labelPrintQueue
    .catch(() => null)
    .then(task);
  // Tail tidak boleh berhenti permanen bila satu job gagal.
  labelPrintQueue = job.catch(() => null);
  return job;
}

// Kategori yang TIDAK perlu cetak label cup (makanan, non-minuman)
const SKIP_LABEL_CATEGORIES = ["makanan", "snack", "pastry", "foto", "photo", "booth", "merchandise", "merch"];

function isBeverageItem(item) {
  // Prioritaskan saklar printLabel per produk jika didefinisikan
  if (item.printLabel === false) return false;
  if (item.printLabel === true) return true;

  // Transaksi lama belum menyimpan printLabel pada item. Untuk cetak ulang,
  // tetap hormati pengaturan menu terkini sebelum memakai fallback kategori.
  const menuItem = getMenu().find((entry) => entry.id === item.id);
  if (menuItem?.printLabel === false) return false;
  if (menuItem?.printLabel === true) return true;

  // Fallback berdasarkan kategori jika properti belum diset
  const cat = String(item.category || "").toLowerCase();
  return !SKIP_LABEL_CATEGORIES.some((kw) => cat.includes(kw));
}

function isLabelPrinterReady() {
  if (!state.labelPrinterCharacteristic) return false;
  const gatt = state.labelPrinterDevice?.gatt;
  return !gatt || gatt.connected;
}

function labelItemCount(items = state.cart) {
  return (items || []).reduce(
    (total, item) => total + (isBeverageItem(item) ? Math.max(1, Number(item.qty || 1)) : 0),
    0,
  );
}

function updateLabelPrinterCheckoutWarning() {
  if (els.printerBadge) {
    els.printerBadge.classList.toggle("hidden", isLabelPrinterReady());
  }
  // Icon label printer di header modal
  if (!els.labelPrinterWarningBtn) return;
  const count = labelItemCount();
  const show = count > 0 && !isLabelPrinterReady();
  els.labelPrinterWarningBtn.hidden = !show;
  if (show) {
    const noun = count === 1 ? "label" : `${count} label`;
    els.labelPrinterWarningBtn.title = `Printer label belum tersambung. ${noun} bisa dicetak ulang dari tab Order.`;
  }
}

let cachedMascotBytes = null;
async function getMascotLogoBytes() {
  if (cachedMascotBytes) return cachedMascotBytes;
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Mascot logo failed to load."));
      img.src = "/assets/logo-miginew-transparent.png";
    });

    const size = 64; // 64px mascot
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(image, 0, 0, size, size);

    const pixels = ctx.getImageData(0, 0, size, size).data;
    const raster = [];
    const widthBytes = size / 8;
    for (let y = 0; y < size; y++) {
      for (let xByte = 0; xByte < widthBytes; xByte++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
          const x = xByte * 8 + bit;
          const index = (y * size + x) * 4;
          const alpha = pixels[index + 3];
          const luminance = 0.299 * pixels[index] + 0.587 * pixels[index + 1] + 0.114 * pixels[index + 2];
          if (alpha > 128 && luminance < 180) {
            byte |= (0x80 >> bit);
          }
        }
        raster.push(byte);
      }
    }

    const xL = widthBytes & 0xff;
    const xH = (widthBytes >> 8) & 0xff;
    const yL = size & 0xff;
    const yH = (size >> 8) & 0xff;

    cachedMascotBytes = [
      0x1b, 0x61, 0x01, // Center align for mascot
      0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH,
      ...raster,
      0x0a, // Line feed
      0x1b, 0x61, 0x00  // Reset to left align
    ];
    return cachedMascotBytes;
  } catch (err) {
    console.warn("Mascot failed to load:", err);
    return [];
  }
}

async function encodeCupLabel(transaction, item, itemIndex, totalItems) {
  const labelSettings = getLabelPrinterSettings();
  const feedMethod = labelSettings.feedMethod;
  const { width: stickerWidth, height: stickerHeight } = getLabelPaperDimensions(labelSettings);

  const toTitleCase = (str) => {
    return String(str || "")
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const drinkName = toTitleCase(item.name || "Minuman");
  const counter = `[${itemIndex + 1}/${totalItems}]`;
  const orderNum = transaction.orderCode || "-";
  const customer = transaction.customer || "Teman Migi";
  const notesText = item.notes || "";
  const tags = notesText.split(" · ").filter(Boolean).map(toTitleCase);
  const variantLine = tags.join(" * ");

  const stickerOffsetX = labelSettings.stickerOffsetX !== undefined ? Number(labelSettings.stickerOffsetX) : 64;

  // Compile list of active elements
  const rawElements = [
    { key: "DrinkName", text: drinkName, enabled: labelSettings.drinkNameEnabled !== false, bold: labelSettings.drinkNameBold !== false, fontSize: normalizeLabelFontScale(labelSettings.drinkNameFontSize), x: labelSettings.drinkNameX !== undefined ? labelSettings.drinkNameX : 12, y: labelSettings.drinkNameY !== undefined ? labelSettings.drinkNameY : 12, width: labelSettings.drinkNameWidth !== undefined ? labelSettings.drinkNameWidth : 200, height: labelSettings.drinkNameMaxHeight !== undefined ? labelSettings.drinkNameMaxHeight : 48 },
    { key: "Notes", text: variantLine, enabled: labelSettings.notesEnabled !== false, bold: labelSettings.notesBold === true, fontSize: normalizeLabelFontScale(labelSettings.notesFontSize), x: labelSettings.notesX !== undefined ? labelSettings.notesX : 12, y: labelSettings.notesY !== undefined ? labelSettings.notesY : 48, width: labelSettings.notesWidth !== undefined ? labelSettings.notesWidth : 280, height: labelSettings.notesMaxHeight !== undefined ? labelSettings.notesMaxHeight : 24 },
    { key: "OrderCode", text: `#${orderNum}`, enabled: labelSettings.orderCodeEnabled !== false, bold: labelSettings.orderCodeBold === true, fontSize: normalizeLabelFontScale(labelSettings.orderCodeFontSize), x: labelSettings.orderCodeX !== undefined ? labelSettings.orderCodeX : 12, y: labelSettings.orderCodeY !== undefined ? labelSettings.orderCodeY : 84, width: labelSettings.orderCodeWidth !== undefined ? labelSettings.orderCodeWidth : 120, height: labelSettings.orderCodeMaxHeight !== undefined ? labelSettings.orderCodeMaxHeight : 24 },
    { key: "Customer", text: customer, enabled: labelSettings.customerEnabled !== false, bold: labelSettings.customerBold === true, fontSize: normalizeLabelFontScale(labelSettings.customerFontSize), x: labelSettings.customerX !== undefined ? labelSettings.customerX : 12, y: labelSettings.customerY !== undefined ? labelSettings.customerY : 110, width: labelSettings.customerWidth !== undefined ? labelSettings.customerWidth : 150, height: labelSettings.customerMaxHeight !== undefined ? labelSettings.customerMaxHeight : 24 },
    { key: "Counter", text: counter, enabled: labelSettings.counterEnabled !== false, bold: labelSettings.counterBold === true, fontSize: normalizeLabelFontScale(labelSettings.counterFontSize), x: labelSettings.counterX !== undefined ? labelSettings.counterX : 240, y: labelSettings.counterY !== undefined ? labelSettings.counterY : 84, width: labelSettings.counterWidth !== undefined ? labelSettings.counterWidth : 80, height: labelSettings.counterMaxHeight !== undefined ? labelSettings.counterMaxHeight : 24 },
    { key: "CustomText", text: labelSettings.customTextValue || "TEMAN", enabled: labelSettings.customTextEnabled === true, bold: labelSettings.customTextBold !== false, fontSize: normalizeLabelFontScale(labelSettings.customTextFontSize), x: labelSettings.customTextX !== undefined ? labelSettings.customTextX : 150, y: labelSettings.customTextY !== undefined ? labelSettings.customTextY : 12, width: labelSettings.customTextWidth !== undefined ? labelSettings.customTextWidth : 100, height: labelSettings.customTextMaxHeight !== undefined ? labelSettings.customTextMaxHeight : 24 }
  ];

  // Add barcode if enabled
  const txDate = transaction.createdAt ? new Date(transaction.createdAt) : new Date();
  const dd = String(txDate.getDate()).padStart(2, '0');
  const mm = String(txDate.getMonth() + 1).padStart(2, '0');
  const yyyy = String(txDate.getFullYear());
  const barcodeValue = `${dd}${mm}${yyyy}`;

  if (labelSettings.barcodeEnabled === true) {
    rawElements.push({
      key: "Barcode",
      text: barcodeValue,
      enabled: true,
      isBarcode: true,
      x: labelSettings.barcodeX !== undefined ? labelSettings.barcodeX : 60,
      y: labelSettings.barcodeY !== undefined ? labelSettings.barcodeY : 130,
      width: labelSettings.barcodeWidth !== undefined ? labelSettings.barcodeWidth : 200,
      height: labelSettings.barcodeMaxHeight !== undefined ? labelSettings.barcodeMaxHeight : 20
    });
  }

  // Filter only active elements
  const activeElements = rawElements.filter(el => el.enabled && el.text);

  // Group elements into vertical rows (same physics as preview)
  const segments = activeElements.map(el => {
    let charHeight = 24;
    if (el.isBarcode) {
      charHeight = el.height + 24;
    } else {
      charHeight = getLabelFontMetrics(el.fontSize).charHeight;
    }
    return { ...el, charHeight };
  });

  segments.sort((a, b) => a.y - b.y);

  const printRows = [];
  for (const segment of segments) {
    let foundRow = printRows.find(r => Math.abs(r.y - segment.y) < 12);
    if (!foundRow) {
      foundRow = {
        y: segment.y,
        segments: [],
        maxCharHeight: 0
      };
      printRows.push(foundRow);
    }
    foundRow.segments.push(segment);
    if (segment.charHeight > foundRow.maxCharHeight) {
      foundRow.maxCharHeight = segment.charHeight;
    }
  }

  printRows.sort((a, b) => a.y - b.y);

  // Re-calculate printedY
  let currentYCalculated = 0;
  printRows.forEach(row => {
    let feedDots = row.y - currentYCalculated;
    if (feedDots < 0) feedDots = 0;
    const printedY = currentYCalculated + feedDots;
    row.segments.forEach(segment => {
      segment.printedY = printedY;
    });
    row.printedY = printedY;
    currentYCalculated = printedY + row.maxCharHeight;
  });

  // ESC/POS Command Compilation
  const ESC = 0x1b, GS = 0x1d;
  const init = [ESC, 0x40];
  let payload = [];
  payload.push(...init);

  // EPPOS dapat menyimpan line spacing/margin dari job sebelumnya. Kunci
  // keduanya agar posisi fisik mengikuti koordinat preview setiap kali cetak.
  const lineSpacing = Math.max(0, Math.min(255, Number(labelSettings.lineSpacing || 20)));
  payload.push(ESC, 0x61, 0x00); // left alignment
  payload.push(GS, 0x4c, 0x00, 0x00); // reset printer left margin
  payload.push(ESC, 0x33, lineSpacing); // explicit line spacing

  const encoder = new TextEncoder();
  let currentY = 0;

  printRows.forEach(row => {
    // EPPOS tidak konsisten memperlakukan ESC J sebagai dot feed pada mode
    // stiker. Gunakan LF dengan line spacing eksplisit agar satu baris tidak
    // meloncat ke label fisik berikutnya.
    const rowHeight = Math.max(1, Math.min(255, row.maxCharHeight));
    payload.push(ESC, 0x33, rowHeight);
    const gapDots = Math.max(0, row.printedY - currentY);
    const blankLines = Math.max(0, Math.round(gapDots / rowHeight) - 1);
    for (let blank = 0; blank < blankLines; blank += 1) payload.push(0x0a);
    currentY += blankLines * rowHeight;

    // Sort segments from left to right to prevent head backward travel issues
    row.segments.sort((a, b) => a.x - b.x);

    row.segments.forEach((segment, segmentIndex) => {
      // 2. Set absolute X position
      const posX = stickerOffsetX + segment.x;
      const nL = posX & 0xff;
      const nH = (posX >> 8) & 0xff;
      payload.push(ESC, 0x24, nL, nH);

      if (segment.isBarcode) {
        // Native ESC/POS Barcode printing
        // Set barcode width (1 dot for compact size)
        payload.push(GS, 0x77, 0x01);
        // Set barcode height
        payload.push(GS, 0x68, segment.height);
        // Set HRI position below barcode
        payload.push(GS, 0x48, 0x02);
        // Print CODE39 barcode (CODE39 needs asterisks wrapping to scan correctly)
        payload.push(GS, 0x6b, 0x04);
        const barcodeText = `*${segment.text}*`;
        payload.push(...encoder.encode(barcodeText));
        payload.push(0x00); // Terminator
      } else {
        // Regular Text
        // Set font family. Some EPPOS firmware ignores ESC M, so also set
        // the equivalent ESC ! font-B bit for the smallest native font.
        const fontMetrics = getLabelFontMetrics(segment.fontSize);
        payload.push(ESC, 0x4d, fontMetrics.fontByte);
        payload.push(ESC, 0x21, fontMetrics.fontByte === 1 ? 0x01 : 0x00);
        // Set bold
        payload.push(ESC, 0x45, segment.bold ? 1 : 0);
        
        // Set font size multiplier
        payload.push(GS, 0x21, fontMetrics.sizeByte);

        // Batasi teks ke kotak elemen, tepi stiker, dan elemen berikutnya pada baris yang sama.
        const nextSegment = row.segments[segmentIndex + 1];
        const widthToLabelEdge = stickerWidth - segment.x;
        const widthToNextElement = nextSegment ? nextSegment.x - segment.x - 4 : widthToLabelEdge;
        const availableWidth = Math.max(0, Math.min(segment.width, widthToLabelEdge, widthToNextElement));
        const fittedText = fitLabelText(segment.text, availableWidth, segment.fontSize);
        payload.push(...encoder.encode(fittedText));
      }
    });

    // 3. Print the line and advance exactly one configured printer row.
    payload.push(0x0a);
    currentY = Math.max(currentY, row.printedY) + rowHeight;
  });

  // Cut/feed settings
  if (feedMethod === "gap") {
    // Do not feed remaining height manually, let the printer's gap sensor do it
    payload.push(GS, 0x0c); 
  } else {
    // Feed sampai pitch berikutnya secara tepat; nilai dapat dikalibrasi sesuai gap fisik roll.
    const pitch = Math.max(stickerHeight, Number(labelSettings.pitch || stickerHeight));
    const remainingFeed = pitch - currentY;
    if (remainingFeed > 0) {
      let rem = remainingFeed;
      while (rem > 255) {
        payload.push(ESC, 0x4a, 255);
        rem -= 255;
      }
      payload.push(ESC, 0x4a, rem);
    }
  }

  payload.push(ESC, 0x32); // restore printer default line spacing for next job

  return new Uint8Array(payload);
}

// Render one label as a monochrome bitmap so the printer receives the same
// font, positions, and wrapping that the preview uses. This is slower than
// native text but avoids firmware-specific ESC/POS font differences.
let _labelFontLoaded = false;

// Cache global untuk gambar label — load sekali per sesi, reuse untuk semua label dalam batch.
// Key = imageSrc (URL/dataURL), Value = HTMLImageElement yang sudah loaded.
const _labelImageCache = new Map();

/**
 * Load gambar untuk label printer dengan cache global.
 * Menghindari reload jaringan/decode berulang untuk setiap label dalam batch.
 */
async function _loadLabelImage(src) {
  if (_labelImageCache.has(src)) return _labelImageCache.get(src);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => { _labelImageCache.set(src, image); resolve(image); };
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

async function encodeCupLabelBitmap(transaction, item, itemIndex, totalItems) {
  const settings = getLabelPrinterSettings();
  if (!_labelFontLoaded && document.fonts?.load) {
    await document.fonts.load("16px Geist");
    _labelFontLoaded = true;
  }
  const { width: stickerWidth, height: stickerHeight } = getLabelPaperDimensions(settings);
  const printerWidth = LABEL_PRINTER_WIDTH_DOTS;
  // Kalibrasi fisik roll 40 mm pada printer 58 mm (RPP02/EPPOS).
  // Seluruh kanvas stiker digeser sebagai satu kesatuan tanpa mengubah jarak antar-elemen.
  const physicalCalibrationX = settings.paperSize === "40x20mm" ? 32 : 0;
  const desiredOffsetX = Math.max(0, Number(settings.stickerOffsetX ?? 64) + physicalCalibrationX);
  const titleCase = (value) => String(value || "").toLowerCase().split(" ").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  const txDate = transaction.createdAt ? new Date(transaction.createdAt) : new Date();
  const barcodeValue = `${String(txDate.getDate()).padStart(2, "0")}${String(txDate.getMonth() + 1).padStart(2, "0")}${txDate.getFullYear()}`;
  const tags = String(item.notes || "").split(" · ").filter(Boolean).map(titleCase);
  const elements = [
    { text: "logo", enabled: settings.logoEnabled === true, isImage: true, imageSrc: "assets/logo-migi-print.png", x: settings.logoX ?? 12, y: settings.logoY ?? 12, width: settings.logoWidth ?? 32, height: settings.logoMaxHeight ?? 32 },
    { text: "custom-image", enabled: settings.customImageEnabled === true && Boolean(settings.customImageData), isImage: true, imageSrc: settings.customImageData, x: settings.customImageX ?? 260, y: settings.customImageY ?? 12, width: settings.customImageWidth ?? 48, height: settings.customImageMaxHeight ?? 48 },
    { text: titleCase(item.name || "Minuman"), enabled: settings.drinkNameEnabled !== false, bold: settings.drinkNameBold !== false, fontSize: settings.drinkNameFontSize, x: settings.drinkNameX ?? 12, y: settings.drinkNameY ?? 12, width: settings.drinkNameWidth ?? 200, height: settings.drinkNameMaxHeight ?? 48 },
    { text: tags.join(" * "), enabled: settings.notesEnabled !== false, bold: settings.notesBold === true, fontSize: settings.notesFontSize, x: settings.notesX ?? 12, y: settings.notesY ?? 48, width: settings.notesWidth ?? 280, height: settings.notesMaxHeight ?? 24 },
    { text: `#${transaction.orderCode || "-"}`, enabled: settings.orderCodeEnabled !== false, bold: settings.orderCodeBold === true, fontSize: settings.orderCodeFontSize, x: settings.orderCodeX ?? 12, y: settings.orderCodeY ?? 84, width: settings.orderCodeWidth ?? 120, height: settings.orderCodeMaxHeight ?? 24 },
    { text: transaction.customer || "Teman Migi", enabled: settings.customerEnabled !== false, bold: settings.customerBold === true, fontSize: settings.customerFontSize, x: settings.customerX ?? 12, y: settings.customerY ?? 110, width: settings.customerWidth ?? 150, height: settings.customerMaxHeight ?? 24 },
    { text: transaction.serviceType === "take_away" ? "TA" : "DI", enabled: settings.serviceTypeEnabled !== false, bold: false, fontSize: settings.serviceTypeFontSize ?? 16, x: settings.serviceTypeX ?? 214, y: settings.serviceTypeY ?? 88, width: settings.serviceTypeWidth ?? 64, height: settings.serviceTypeMaxHeight ?? 24 },
    { text: `[${itemIndex + 1}/${totalItems}]`, enabled: settings.counterEnabled !== false, bold: settings.counterBold === true, fontSize: settings.counterFontSize, x: settings.counterX ?? 240, y: settings.counterY ?? 84, width: settings.counterWidth ?? 80, height: settings.counterMaxHeight ?? 24 },
    { text: settings.customTextValue || "TEMAN", enabled: settings.customTextEnabled === true, bold: settings.customTextBold !== false, fontSize: settings.customTextFontSize, x: settings.customTextX ?? 150, y: settings.customTextY ?? 12, width: settings.customTextWidth ?? 100, height: settings.customTextMaxHeight ?? 24 },
    { text: barcodeValue, enabled: settings.barcodeEnabled === true, barcode: true, x: settings.barcodeX ?? 60, y: settings.barcodeY ?? 130, width: settings.barcodeWidth ?? 200, height: settings.barcodeMaxHeight ?? 20 }
  ].filter((element) => element.enabled && (element.text || element.isImage));

  // Pakai cache global — gambar diload sekali per sesi, label ke-2 dst langsung dari cache.
  const loadedImages = new Map();
  await Promise.all(
    elements
      .filter((element) => element.isImage && element.imageSrc)
      .map(async (element) => {
        const img = await _loadLabelImage(element.imageSrc);
        if (img) loadedImages.set(element.imageSrc, img);
      })
  );

  // Render terlebih dahulu pada kanvas ukuran stiker (mis. 320x160 untuk 40x20mm)
  // agar posisi relatif antar-elemen 100% identik dengan live preview.
  const stickerCanvas = document.createElement("canvas");
  stickerCanvas.width = Math.max(1, stickerWidth);
  stickerCanvas.height = Math.max(1, stickerHeight);
  const stickerCtx = stickerCanvas.getContext("2d", { willReadFrequently: true });
  stickerCtx.fillStyle = "#ffffff";
  stickerCtx.fillRect(0, 0, stickerCanvas.width, stickerCanvas.height);
  stickerCtx.fillStyle = "#000000";
  stickerCtx.textBaseline = "top";

  elements.forEach((element) => {
    const x = Number(element.x || 0);
    const y = Number(element.y || 0);
    if (element.isImage) {
      const sourceImage = loadedImages.get(element.imageSrc);
      if (!sourceImage) return;
      stickerCtx.drawImage(sourceImage, x, y, Math.max(1, Math.round(element.width)), Math.max(1, Math.round(element.height)));
      return;
    }
    if (element.barcode) {
      const barWidth = Math.max(1, Math.floor(Math.min(element.width, 72) / (element.text.length * 8)));
      const totalBarWidth = element.text.length * 8 * barWidth;
      const barStartX = x + Math.max(0, Math.round((Number(element.width || totalBarWidth) - totalBarWidth) / 2));
      const barHeight = Math.max(10, Number(element.height || 20));
      for (let i = 0; i < element.text.length * 8; i += 1) {
        if ((i + element.text.charCodeAt(i % element.text.length)) % 3 !== 1) {
          stickerCtx.fillRect(barStartX + i * barWidth, y, barWidth, barHeight);
        }
      }
      stickerCtx.font = "9px Courier New, monospace";
      const textWidth = stickerCtx.measureText(element.text).width;
      const textStartX = x + Math.max(0, Math.round((Number(element.width || totalBarWidth) - textWidth) / 2));
      stickerCtx.fillText(element.text, textStartX, y + barHeight + 2);
      return;
    }
    const metrics = getLabelFontMetrics(element.fontSize);
    const px = metrics.pixelSize;
    stickerCtx.font = `${element.bold ? "bold " : ""}${px}px Geist, Arial, sans-serif`;
    // Samakan dengan padding 2px atas/bawah dan 4px kiri/kanan pada live preview.
    const textX = x + 4;
    const textY = y + 2;
    const maxWidth = Math.max(1, Number(element.width || 0) - 8);
    const maxHeight = Math.max(metrics.charHeight, Number(element.height || metrics.charHeight));
    const words = String(element.text).trim().split(/\s+/);
    const lines = [];
    let line = "";
    words.forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (stickerCtx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        if (line) lines.push(line);
        line = word;
      }
    });
    if (line) lines.push(line);
    const maxLines = Math.max(1, Math.floor(maxHeight / metrics.charHeight));
    lines.slice(0, maxLines).forEach((textLine, lineIndex) => {
      stickerCtx.fillText(textLine, textX, textY + lineIndex * metrics.charHeight);
    });
  });

  // Cek batas piksel hitam paling kanan dan paling bawah pada stiker.
  // Jarak antar label hanya 0.25 cm (2.5 mm = 20 dot). Bila tinggi raster yang
  // dikirim melebihi ~136 dot (dari tinggi stiker 160 dot), head sudah melewati
  // awal gap 0.25 cm saat perintah GS FF (0x1d 0x0c) dijalankan sehingga sensor
  // melewatkan gap tersebut.
  const stickerPixels = stickerCtx.getImageData(0, 0, stickerCanvas.width, stickerCanvas.height).data;
  let maxBlackX = -1;
  let maxBlackY = -1;
  for (let y = 0; y < stickerCanvas.height; y += 1) {
    for (let x = 0; x < stickerCanvas.width; x += 1) {
      const idx = (y * stickerCanvas.width + x) * 4;
      if (stickerPixels[idx] < 180) {
        if (x > maxBlackX) maxBlackX = x;
        if (y > maxBlackY) maxBlackY = y;
      }
    }
  }
  const offsetX = maxBlackX >= 0
    ? Math.max(0, Math.min(desiredOffsetX, printerWidth - 2 - maxBlackX))
    : Math.max(0, Math.min(printerWidth - 1, desiredOffsetX));

  // Sisakan minimal 22 dot (2.75 mm) sebelum ujung stiker 160 dot agar sensor gap
  // selalu menangkap celah 0.25 cm (20 dot) dengan akurat pada GS FF (0x1d 0x0c).
  const maxSafeRasterY = settings.feedMethod === "manual"
    ? stickerHeight
    : Math.max(80, stickerHeight - 22);
  const sourceHeight = Math.max(1, maxBlackY + 2);
  const targetHeight = sourceHeight > maxSafeRasterY ? maxSafeRasterY : sourceHeight;

  const canvas = document.createElement("canvas");
  canvas.width = printerWidth;
  canvas.height = Math.max(1, stickerHeight);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(stickerCanvas, 0, 0, stickerCanvas.width, sourceHeight, offsetX, 0, stickerCanvas.width, targetHeight);

  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const widthBytes = Math.ceil(canvas.width / 8);
  const raster = [];
  for (let y = 0; y < canvas.height; y += 1) {
    for (let xByte = 0; xByte < widthBytes; xByte += 1) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit += 1) {
        const x = xByte * 8 + bit;
        const index = (y * canvas.width + x) * 4;
        if (pixels[index] < 180) byte |= 0x80 >> bit;
      }
      raster.push(byte);
    }
  }

  let lastActiveRow = -1;
  for (let y = canvas.height - 1; y >= 0 && lastActiveRow < 0; y -= 1) {
    for (let xByte = 0; xByte < widthBytes; xByte += 1) {
      if (raster[y * widthBytes + xByte] !== 0) {
        lastActiveRow = y;
        break;
      }
    }
  }
  const trimmedHeight = Math.min(
    settings.feedMethod === "manual" ? canvas.height : maxSafeRasterY + 2,
    Math.max(1, lastActiveRow + 3),
  );
  const trimmedRaster = raster.slice(0, trimmedHeight * widthBytes);

  const xL = widthBytes & 0xff;
  const xH = (widthBytes >> 8) & 0xff;
  const yL = trimmedHeight & 0xff;
  const yH = (trimmedHeight >> 8) & 0xff;
  const feedBytes = settings.feedMethod === "manual"
    ? (() => {
        const bytes = [];
        let remaining = Math.max(0, Number(settings.pitch || stickerHeight) - trimmedHeight);
        while (remaining > 255) { bytes.push(0x1b, 0x4a, 255); remaining -= 255; }
        if (remaining > 0) bytes.push(0x1b, 0x4a, remaining);
        return bytes;
      })()
    : [0x1d, 0x0c];
  return new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x00, 0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH, ...trimmedRaster, ...feedBytes]);
}


async function performCupLabelPrint(transaction) {
  if (!isLabelPrinterReady()) return false; // Label printer opsional
  // Expand items by qty and filter beverages only
  const labelItems = [];
  for (const item of (transaction.items || [])) {
    if (!isBeverageItem(item)) continue;
    const qty = Number(item.qty || 1);
    for (let q = 0; q < qty; q++) {
      labelItems.push(item);
    }
  }
  if (!labelItems.length) return true;

  const labelSettings = getLabelPrinterSettings();
  const printEngine = labelSettings.printEngine || "bitmap";
  const delayMs = Math.max(400, Number(labelSettings.labelDelay || 500));

  try {
    if (!isLabelPrinterReady()) throw new Error("Koneksi label printer terputus.");

    // Pre-encode semua label secara paralel di memori sebelum dikirim ke printer.
    const allBytes = await Promise.all(
      labelItems.map((item, i) =>
        printEngine === "native"
          ? encodeCupLabel(transaction, item, i, labelItems.length)
          : encodeCupLabelBitmap(transaction, item, i, labelItems.length)
      )
    );

    if (!isLabelPrinterReady()) throw new Error("Koneksi label printer terputus.");

    for (let i = 0; i < allBytes.length; i++) {
      if (!isLabelPrinterReady()) throw new Error("Koneksi label printer terputus.");
      await writeLabelPrinterChunks(allBytes[i]);
      if (i < allBytes.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    toast(`${labelItems.length} label cup dicetak.`);
    return true;
  } catch (error) {
    console.warn("[Label] Cetak label gagal:", error);
    // Null-kan characteristic hanya jika GATT memang sudah terputus.
    // Error sementara (timeout, buffer penuh) tidak perlu mematikan printer —
    // ini mencegah job berikutnya di antrian di-skip hanya karena gangguan sesaat.
    const gattDisconnected = !state.labelPrinterDevice?.gatt?.connected;
    if (gattDisconnected) {
      state.labelPrinterCharacteristic = null;
      setLabelPrinterStatus("Terputus", "disconnected", "Label printer terputus. Sambungkan ulang.");
    }
    toast(`Cetak label gagal: ${error.message}`);
    return false;
  }
}

function printCupLabels(transaction) {
  return enqueueLabelPrint(() => performCupLabelPrint(transaction));
}

let currentCustomizingItemId = "";
let currentCustomizingUnitIndex = -1; // -1 = semua unit, >= 0 = unit spesifik

/**
 * Buka modal kustomisasi untuk 1 unit spesifik dari item qty > 1.
 * Split dilakukan SETELAH save agar tidak di-merge ulang oleh mergeLineItems.
 */
function splitAndCustomizeUnit(itemId, unitIndex) {
  const item = state.cart.find((entry) => entry.id === itemId);
  if (!item) return;
  // Simpan context: item mana & unit ke berapa yang sedang diedit
  currentCustomizingItemId = itemId;
  currentCustomizingUnitIndex = unitIndex;
  openItemCustomModal(itemId);
}


function openItemCustomModal(itemId) {
  const item = state.cart.find((entry) => entry.id === itemId);
  if (!item) return;
  currentCustomizingItemId = itemId;
  
  const editingUnit = currentCustomizingUnitIndex; // -1 = semua, >=0 = unit spesifik
  const unitLabel = editingUnit >= 0
    ? `${item.name} — Catatan #${editingUnit + 1}`
    : item.name;
  if (els.customItemName) els.customItemName.textContent = unitLabel;

  // Sembunyikan "Terapkan ke" jika sedang edit unit spesifik (sudah jelas 1 unit)
  if (item.qty > 1 && editingUnit < 0) {
    if (els.customApplyGroup) els.customApplyGroup.hidden = false;
    if (els.customApplyAllBtn) els.customApplyAllBtn.textContent = `Semua (${item.qty}x)`;
    els.customApplyTarget?.querySelectorAll("button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.value === "ALL");
    });
  } else {
    if (els.customApplyGroup) els.customApplyGroup.hidden = true;
  }

  // Parsing existing notes
  const notesStr = (item.notes || "").toUpperCase();
  
  // Temp (ICE/HOT)
  const isHot = notesStr.includes("HOT");
  els.customTemp?.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === (isHot ? "HOT" : "ICE"));
  });

  // Level es hanya relevan untuk minuman dingin.
  const iceValue = notesStr.includes("NO ICE")
    ? "NO ICE"
    : notesStr.includes("LESS ICE")
      ? "LESS ICE"
      : notesStr.includes("EXTRA ICE")
        ? "EXTRA ICE"
        : "NORMAL ICE";
  els.customIce?.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === iceValue);
  });
  syncCustomIceVisibility();

  // Sugar
  let sugarVal = "NORMAL";
  if (notesStr.includes("LESS SUGAR")) sugarVal = "LESS SUGAR";
  else if (notesStr.includes("NO SUGAR")) sugarVal = "NO SUGAR";
  els.customSugar?.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === sugarVal);
  });

  // Size
  const isLarge = notesStr.includes("LARGE");
  els.customSize?.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === (isLarge ? "LARGE" : "REGULAR"));
  });

  // Custom text note
  let customText = (item.notes || "");
  const standardTags = ["ICE", "HOT", "NORMAL ICE", "LESS ICE", "NO ICE", "EXTRA ICE", "NORMAL", "LESS SUGAR", "NO SUGAR", "REGULAR", "LARGE"];
  standardTags.forEach((tag) => {
    customText = customText.replace(new RegExp(`\\b${tag}\\b`, "gi"), "");
  });
  customText = customText.replace(/·/g, "").replace(/\s+/g, " ").trim();
  if (els.customTextNote) els.customTextNote.value = customText;

  if (els.itemCustomModal) {
    els.itemCustomModal.classList.add("open");
    els.itemCustomModal.setAttribute("aria-hidden", "false");
  }
}

function closeItemCustomModal() {
  if (els.itemCustomModal) {
    els.itemCustomModal.classList.remove("open");
    els.itemCustomModal.setAttribute("aria-hidden", "true");
  }
  currentCustomizingItemId = "";
  currentCustomizingUnitIndex = -1;
}

function saveItemCustomization(event) {
  if (event) event.preventDefault();
  const item = state.cart.find((entry) => entry.id === currentCustomizingItemId);
  if (!item) {
    closeItemCustomModal();
    return;
  }

  // Get active choices
  const tempBtn = els.customTemp?.querySelector("button.active");
  const iceBtn = els.customIce?.querySelector("button.active");
  const sugarBtn = els.customSugar?.querySelector("button.active");
  const sizeBtn = els.customSize?.querySelector("button.active");
  const customText = els.customTextNote?.value.trim();

  // Combine into formatted string
  const tags = [];
  if (tempBtn && tempBtn.dataset.value) tags.push(tempBtn.dataset.value);
  if (tempBtn?.dataset.value === "ICE" && iceBtn?.dataset.value && iceBtn.dataset.value !== "NORMAL ICE") {
    tags.push(iceBtn.dataset.value);
  }
  if (sugarBtn && sugarBtn.dataset.value) tags.push(sugarBtn.dataset.value);
  if (sizeBtn && sizeBtn.dataset.value) tags.push(sizeBtn.dataset.value);
  if (customText) tags.push(customText.toUpperCase());

  const newNotes = tags.join(" · ");

  // Mode edit unit spesifik (dari tombol ✏️ per baris)
  if (currentCustomizingUnitIndex >= 0 && item.qty > 1) {
    // Split 1 unit keluar, beri notes baru — lakukan DI SINI (saat save), bukan sebelumnya
    item.qty -= 1;
    state.cart.push({
      ...item,
      id: `${item.id.split("-split-")[0]}-split-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      qty: 1,
      notes: newNotes,
    });
  } else {
    // Mode lama: apply ke semua atau applyTarget ONE
    const applyTarget = els.customApplyTarget?.querySelector("button.active")?.dataset.value || "ALL";
    if (item.qty > 1 && applyTarget === "ONE") {
      item.qty -= 1;
      state.cart.push({
        ...item,
        id: `${item.id.split("-split-")[0]}-split-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        qty: 1,
        notes: newNotes,
      });
    } else {
      item.notes = newNotes;
    }
  }

  // Re-render cart (which merges items with same notes if applicable)
  renderCart();
  closeItemCustomModal();
}


async function printThermalReceipt(transaction, kind = "paid") {
  try {
    const bytes = await encodeEscPosReceipt(transaction, kind);
    await writeReceiptPrinterChunks(bytes, state.printerCharacteristic);
    toast("Struk dikirim ke printer termal.");
    return true;
  } catch (error) {
    console.warn("[Receipt] Cetak struk gagal:", error);
    // Null-kan characteristic hanya jika GATT memang sudah terputus.
    // Error sementara (buffer penuh, timeout) tidak perlu mematikan koneksi —
    // printer masih tersambung dan bisa dicoba cetak ulang tanpa konek ulang.
    const gattDisconnected = !state.printerDevice?.gatt?.connected;
    if (gattDisconnected) {
      state.printerCharacteristic = null;
      promptPrinterConnection();
    }
    toast(`Cetak Bluetooth gagal: ${error.message}`);
    return false;
  }
}

function promptPrinterConnection() {
  setPrinterStatus("Belum tersambung", "disconnected", "Printer belum nyambung. Sambungkan dulu lalu cetak ulang.");
  // Tampilkan banner di dalam modal order (jika sedang terbuka) — tidak pakai window.alert agar cart tidak hilang
  syncReceiptPrinterWarning();
  if (!els.orderModal?.classList.contains("open")) {
    // Modal tidak terbuka — buka dropdown printer seperti biasa
    togglePrinterDropdown(true);
  }
}

function syncReceiptPrinterWarning() {
  if (!els.receiptPrinterWarningBtn) return;
  const show = !state.printerCharacteristic;
  els.receiptPrinterWarningBtn.hidden = !show;
}

function ensurePrinterReadyForOrderPrint() {
  if (state.printerCharacteristic) return true;
  // Printer belum tersambung: tampilkan banner peringatan di modal, tapi tetap izinkan checkout
  // agar cart tidak hilang. Crew bisa sambungkan printer lalu cetak ulang dari tab Order.
  syncReceiptPrinterWarning();
  return true;
}

function generateBoothCode() {
  const sessions = getLegacyBoothSessions();
  let code = "";
  do {
    code = `A${Math.floor(100 + Math.random() * 900)}`;
  } while (sessions.some((session) => session.code === code));
  return code;
}

function createBoothQueue(transaction) {
  if (!transaction.sendToBooth || transaction.boothPackage === "none") return "";
  if (!state.pendingBoothCode) state.pendingBoothCode = generateBoothCode();
  return upsertPendingBoothSession(transaction);
}

// Timer safety: pastikan orderProcessing tidak stuck. Dibatalkan jika
// setOrderProcessing(false) dipanggil lebih dulu.
let _orderProcessingSafetyTimer = null;

function setOrderProcessing(active, label = "Memproses...") {
  // Batalkan timer lama apapun dulu
  if (_orderProcessingSafetyTimer !== null) {
    clearTimeout(_orderProcessingSafetyTimer);
    _orderProcessingSafetyTimer = null;
  }

  state.orderProcessing = active;
  const submitButton = els.orderForm?.querySelector('button[type="submit"]');
  [els.checkoutBtn, els.billOrderBtn, submitButton, els.clearCart, els.cancelOrderModal].forEach((button) => {
    if (button) button.disabled = active;
  });
  if (submitButton) {
    if (active) {
      // Prioritas: gunakan data-idle-text dari HTML sebagai sumber kebenaran,
      // baru gunakan textContent saat ini sebagai fallback.
      submitButton.dataset.idleText = submitButton.dataset.idleText || submitButton.textContent;
      submitButton.textContent = label;
    } else {
      // Restore: data-idle-text dari HTML lebih terpercaya dari runtime state
      const idleText = submitButton.dataset.idleText || "Bayar & Cetak";
      submitButton.textContent = idleText;
    }
  }
  if (els.billOrderBtn) {
    const idleText = els.billOrderBtn.dataset.idleText || "Bayar Nanti";
    els.billOrderBtn.textContent = active ? "Menyimpan..." : idleText;
  }
  if (!active) syncOnlineOrderFields();

  // Safety net: auto-reset setelah 30 detik agar tombol tidak pernah stuck
  // disabled selamanya karena exception tak terduga atau timeout Bluetooth.
  if (active) {
    _orderProcessingSafetyTimer = setTimeout(() => {
      _orderProcessingSafetyTimer = null;
      if (state.orderProcessing) {
        console.warn("[Safety] orderProcessing stuck — auto-reset setelah 30 detik.");
        setOrderProcessing(false);
      }
    }, 30_000);
  }
}

function checkout() {
  if (state.orderProcessing) return;
  if (!state.cart.length) {
    toast("Keranjang masih kosong.");
    return;
  }
  if (state.orderType === "staff_drink") {
    toast("Staff Drink langsung checkout dan cetak struk, tidak memakai bill.");
    return;
  }
  if (!validateStockForCart()) return;
  openOrderModal();
}

function clearActiveOrder({ silent = false } = {}) {
  removePendingBoothSession();
  state.cart = [];
  state.pendingBoothCode = "";
  els.paidAmount.value = "";
  els.customerName.value = "";
  els.tableNumber.value = "";
  els.orderCustomerName.value = "";
  els.orderTableNumber.value = "";
  if (els.orderShift) els.orderShift.value = currentShiftName();
  setOnlineOrderFieldValues({});
  setOrderChannel("Kasir");
  resetOrderAdjustments();
  state.activeDraftId = "";
  state.payingDraftMode = false;
  els.boothPackage.value = "classic";
  closeOrderModal();
  renderCart();
  syncMenuGridQuantities();
  renderBoothQueue();
  renderOrders();
  if (!silent) toast("Order dibatalkan.");
  completeDeferredShiftLogout();
}

async function printBill(options = {}) {
  const openInvoiceAfter = Boolean(options && typeof options === "object" && options.openInvoiceAfter === true);
  if (state.orderProcessing) return;
  setOrderProcessing(true, "Mengecek...");
  try {
    if (!state.cart.length) {
      toast("Keranjang masih kosong.");
      return;
    }
    els.customerName.value = els.orderCustomerName.value.trim();
    els.tableNumber.value = els.orderTableNumber.value.trim();
    const draft = currentTransaction(true);
    const savedDraftId = draft.id;
    clearPendingDelete("transaction", draft.id);
    draft.payment = "Bill";
    draft.paid = 0;
    draft.change = 0;
    rememberOnlineCustomerPhone(draft.customer, draft.customerPhone);
    const drafts = getOrderDrafts().filter((entry) => entry.id !== draft.id);
    drafts.unshift(draft);
    saveOrderDrafts(drafts.slice(0, 200));
    await saveOfflineTransaction({
      ...draft,
      localId: draft.id,
      idempotencyKey: draft.id,
      syncStatus: "PENDING_SYNC",
      printStatus: "PRINT_PENDING",
    }).catch(() => null);
    if (navigator.onLine) await syncPendingTransactions({ pull: false }).catch(() => null);
    const printStatus = "PRINT_PENDING";
    draft.printStatus = printStatus;
    patchLocalOrderDraft(draft.id, { printStatus });
    await saveOfflineTransaction(
      { ...draft, localId: draft.id, idempotencyKey: draft.id },
      { syncStatus: "PENDING_SYNC", printStatus },
    ).catch(() => null);
    if (navigator.onLine) await syncPendingTransactions({ pull: false }).catch(() => null);
    
    clearActiveOrder({ silent: true });
    if (openInvoiceAfter) {
      setActiveView("orders");
      state.orderStatus = "unpaid";
      els.orderStatusTabs?.querySelectorAll("button[data-order-status]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.orderStatus === "unpaid");
      });
    }
    renderOrders();
    renderPendingSync();

    // Cetak label cup otomatis saat bill dibuat agar barista bisa langsung
    // memproses minuman sebelum pelanggan membayar.
    printCupLabels(draft).catch((err) => console.warn("[Label] Cetak label bill gagal:", err));

    if (openInvoiceAfter) {
      openInvoicePreview(savedDraftId);
      toast("Order disimpan di Belum Bayar. Invoice siap dibagikan.");
    } else {
      toast("Order disimpan ke daftar Belum Dibayar.");
    }
    completeDeferredShiftLogout();
  } finally {
    setOrderProcessing(false);
  }
}

function renderHistory() {
  const history = filteredMonthHistory();
  if (els.historyList) {
    els.historyList.innerHTML = history.length
      ? history
          .map(
            (transaction) => `
              <article class="history-card">
                <div>
                  <strong>${transaction.orderCode || transaction.id} · ${money(transaction.grandTotal)}${isStaffDrinkTransaction(transaction) ? " · Staff Drink" : ""}</strong>
                  <p>${new Date(transaction.createdAt).toLocaleString("id-ID")} · ${transactionShift(transaction)} · ${transactionEmployeeDisplay(transaction)} · ${!isStaffDrinkTransaction(transaction) ? (transaction.serviceType === "take_away" ? "Take Away · " : "Dine In · ") : ""}${transaction.customer} · ${transactionPaymentMethod(transaction)}${transaction.discountTotal ? ` · Diskon ${money(transaction.discountTotal)}` : ""}${transaction.boothCode ? ` · Booth ${transaction.boothCode}` : ""}</p>
                  <p>${mergeLineItems(transaction.items).map((item) => `${item.qty}x ${item.name}`).join(", ")}</p>
                </div>
              </article>
            `,
          )
          .join("")
      : `<div class="empty-state">Belum ada transaksi di bulan ini.</div>`;
  }

  const today = selectedDailyDate();
  const todayPeriodKey = `month:${today.slice(0, 7)}`;
  if (analyticsLoadFailedForPeriod(todayPeriodKey)) {
    const activeShift = currentShiftName();
    if (els.activeShiftLabel) els.activeShiftLabel.textContent = `${activeShift} aktif`;
    els.shiftTotal.textContent = "-";
    els.shiftCount.textContent = `${activeShift} · data belum dimuat`;
    updateShiftChip(0);
    renderDailySummaryLoadError(today, state.analyticsLoadError);
    return;
  }
  const todayTransactions = analyticsSourceForMonth(today.slice(0, 7)).filter((entry) => transactionReportDate(entry) === today);
  const activeShift = currentShiftName();
  const activeShiftTransactions = revenueTransactions(todayTransactions).filter((entry) => transactionShift(entry) === activeShift);
  if (els.activeShiftLabel) els.activeShiftLabel.textContent = `${activeShift} aktif`;
  els.shiftTotal.textContent = money(activeShiftTransactions.reduce((sum, entry) => sum + entry.grandTotal, 0));
  els.shiftCount.textContent = `${activeShift} · ${activeShiftTransactions.length} transaksi`;
  updateShiftChip(activeShiftTransactions.length);
  renderDailySummary(todayTransactions, today);
}

function updateShiftChip(count = 0) {
  if (!els.shiftChipCount || !els.shiftChip) return;
  els.shiftChipCount.textContent = count === 0 ? "0 order" : `${count} order`;
  els.shiftChip.classList.toggle("has-orders", count > 0);
}

function orderCard(transaction, kind, displayCode = "", options = {}) {
  const items = mergeLineItems(transaction.items).map((item) => `${item.qty}x ${item.name}`).join(", ");
  const orderCode = displayCode || transaction.orderCode || transaction.id;
  const paymentMethod = transactionPaymentMethod(transaction);
  const paymentLabel = transactionPaymentBreakdownLabel(transaction);
  const allowBatchSelect = kind === "unpaid" && Boolean(options.allowBatchSelect);
  const isSelected = allowBatchSelect && Boolean(options.selected);
  const actions = kind === "unpaid"
    ? `
      <div class="history-actions">
        <button class="secondary-button compact" data-pay-draft="${transaction.id}" type="button">Bayar</button>
        ${isOnlineInvoiceTransaction(transaction) ? `<button class="secondary-button compact whatsapp-text" data-online-invoice="${escapeHtml(transaction.id)}" type="button">Buat Invoice</button>` : ""}
        <button class="secondary-button compact" data-edit-draft="${transaction.id}" type="button">Tambah Menu</button>
        <button class="secondary-button compact" data-print-label="${transaction.id}" data-print-kind="bill" type="button">Cetak Label Cup</button>
        <button class="secondary-button compact" data-reprint-order="${transaction.id}" data-reprint-kind="bill" type="button">Cetak Bill</button>
        ${isOwner() ? `<button class="secondary-button compact danger-text" data-delete-draft="${transaction.id}" type="button">Hapus</button>` : ""}
      </div>
    `
    : kind === "kitchen"
      ? `
        <div class="history-actions">
          <button class="secondary-button compact" data-complete-kitchen-order="${transaction.id}" type="button">Selesai Dibuat</button>
          <button class="secondary-button compact" data-print-label="${transaction.id}" data-print-kind="paid" type="button">Cetak Label Cup</button>
          <button class="secondary-button compact" data-reprint-order="${transaction.id}" data-reprint-kind="paid" type="button">Cetak Ulang Struk</button>
          ${isOwner() ? `<button class="secondary-button compact danger-text" data-delete-transaction="${transaction.id}" type="button">Hapus</button>` : ""}
        </div>
      `
    : `
      <div class="history-actions">
        ${isOwner() ? `<button class="secondary-button compact" data-edit-transaction="${transaction.id}" type="button">Edit Struk</button>` : ""}
        <button class="secondary-button compact" data-print-label="${transaction.id}" data-print-kind="paid" type="button">Cetak Label Cup</button>
        <button class="secondary-button compact" data-reprint-order="${transaction.id}" data-reprint-kind="paid" type="button">Cetak Ulang Struk</button>
        ${
          isStaffDrinkTransaction(transaction)
            ? ""
            : `<label class="payment-edit-control">
                <span>Pembayaran</span>
                <select data-edit-payment="${transaction.id}">
                  ${paymentReportMethods().map((method) => `<option value="${method}" ${paymentMethod === method ? "selected" : ""}>${method}</option>`).join("")}
                </select>
              </label>`
        }
        ${isOwner() ? `<button class="secondary-button compact danger-text" data-delete-transaction="${transaction.id}" type="button">Hapus</button>` : ""}
      </div>
    `;

  const cardBody = `
      <div>
        <strong>${kind === "kitchen" ? "☕ " : ""}${escapeHtml(orderCode)} · ${money(transaction.grandTotal)}</strong>
        <p>${new Date(transaction.createdAt).toLocaleString("id-ID")} · ${escapeHtml(transaction.channel || "Kasir")} · ${!isStaffDrinkTransaction(transaction) ? (transaction.serviceType === "take_away" ? "Take Away" : "Dine In") + " · " : ""}${escapeHtml(transaction.customer)} · ${escapeHtml(paymentLabel)}</p>
        <p>${escapeHtml(items)}</p>
        ${kind === "unpaid" && isOnlineInvoiceTransaction(transaction) ? onlineOrderMetaHtml(transaction) : ""}
      </div>
      ${actions}
  `;

  if (allowBatchSelect) {
    return `
      <article class="history-card order-card-row has-batch-select${isSelected ? " is-selected" : ""}" data-draft-card="${escapeHtml(transaction.id)}">
        <label class="order-select-check" title="Pilih untuk gabung bayar">
          <input type="checkbox" data-select-draft="${escapeHtml(transaction.id)}" ${isSelected ? "checked" : ""} aria-label="Pilih order ${escapeHtml(orderCode)}" />
        </label>
        <div class="order-card-main">
          ${cardBody}
        </div>
      </article>
    `;
  }

  return `
    <article class="history-card order-card-row${kind === "kitchen" ? " kitchen-order-card" : ""}">
      ${cardBody}
    </article>
  `;
}

async function reprintOrder(id, kind) {
  const source = kind === "bill" ? getOrderDrafts() : getHistory();
  const transaction = source.find((entry) => entry.id === id);
  if (!transaction) {
    toast("Data order tidak ditemukan.");
    return;
  }
  const printed = await printReceipt(transaction, kind === "bill" ? "bill" : "paid");
  await updateOfflineTransaction(transaction.localId || transaction.id, { printStatus: printed ? "PRINTED" : "PRINT_FAILED" }).catch(() => null);
  renderPendingSync();
  toast("Perintah cetak ulang dikirim.");
}

function removeTransactionFromLocalHistory(id) {
  writeJson(storageKeys.history, getHistory().filter((entry) => entry.id !== id));
}

async function deletePaidTransaction(id) {
  if (!id) return;
  if (!isOwner()) {
    toast("Hapus transaksi sudah dibayar hanya untuk Owner.");
    return;
  }
  const transaction = getHistory().find((entry) => entry.id === id);
  rememberDeletedTransaction(id, transaction?.createdAt);
  if (navigator.onLine) {
    try {
      await deleteTransactionInSupabase(id);
      removeTransactionFromLocalHistory(id);
      await pullTransactionsFromSupabase({ render: false }).catch(() => null);
      renderAll();
      toast("Transaksi dihapus dari laporan.");
      return;
    } catch {
      queuePendingDelete("transaction", id);
    }
  } else {
    queuePendingDelete("transaction", id);
  }

  removeTransactionFromLocalHistory(id);
  renderAll();
  toast("Transaksi dihapus lokal. Akan sync saat online.");
}

async function editPaidPayment(id, paymentValue) {
  const history = getHistory();
  const index = history.findIndex((entry) => entry.id === id);
  if (index === -1) {
    toast("Transaksi tidak ditemukan.");
    return;
  }
  const transaction = history[index];
  if (isStaffDrinkTransaction(transaction)) {
    toast("Staff Drink tidak memakai metode pembayaran normal.");
    return;
  }
  const payment = paymentReportMethods().includes(paymentValue) ? paymentValue : "Tunai";
  const onlinePayment = isOnlineChannel(payment);
  const paid = payment === "Tunai" ? Math.max(Number(transaction.paid || 0), Number(transaction.grandTotal || 0)) : Number(transaction.grandTotal || 0);
  const next = {
    ...transaction,
    channel: onlinePayment ? payment : isOnlineChannel(transaction.channel) ? "Kasir" : transaction.channel || "Kasir",
    payment,
    paid,
    change: payment === "Tunai" ? Math.max(0, paid - Number(transaction.grandTotal || 0)) : 0,
    paymentEditedAt: new Date().toISOString(),
  };
  history[index] = next;
  writeJson(storageKeys.history, history.slice(0, 2000));
  patchAnalyticsPeriodTransaction(id, {
    channel: next.channel,
    payment: next.payment,
    paid: next.paid,
    change: next.change,
    paymentEditedAt: next.paymentEditedAt,
  });
  await saveOfflineTransaction(
    { ...next, localId: next.id, idempotencyKey: next.id },
    { syncStatus: "PENDING_SYNC", printStatus: next.printStatus || "PRINT_PENDING" },
  ).catch(() => null);
  if (navigator.onLine) await syncPendingTransactions({ pull: false }).catch(() => null);
  renderAll();
  toast("Metode pembayaran diperbarui.");
}

async function completeKitchenOrder(id) {
  const history = getHistory();
  const index = history.findIndex((entry) => entry.id === id);
  if (index === -1) return toast("Order belum dibuat tidak ditemukan.");
  const transaction = history[index];
  if (!isKitchenPendingTransaction(transaction)) return toast("Order ini sudah selesai dibuat.");
  const now = new Date().toISOString();
  const next = {
    ...transaction,
    kitchenStatus: "done",
    kitchenCompletedAt: now,
    updatedAt: now,
  };
  history[index] = next;
  writeJson(storageKeys.history, history.slice(0, 2000));
  patchAnalyticsPeriodTransaction(id, {
    kitchenStatus: next.kitchenStatus,
    kitchenCompletedAt: next.kitchenCompletedAt,
    updatedAt: next.updatedAt,
  });
  await saveOfflineTransaction(
    { ...next, localId: next.id, idempotencyKey: next.id },
    { syncStatus: "PENDING_SYNC", printStatus: next.printStatus || "PRINT_PENDING" },
  ).catch(() => null);
  if (navigator.onLine) await syncPendingTransactions({ pull: false }).catch(() => null);
  renderAll();
  toast("Order selesai dibuat dan masuk ke tab Selesai.");
}

function editedTransaction() {
  return getHistory().find((entry) => entry.id === state.editingTransactionId) || null;
}

function renderTransactionEditModal() {
  const transaction = editedTransaction();
  if (!transaction) return;
  state.editingTransactionItems = mergeLineItems(state.editingTransactionItems);
  const items = state.editingTransactionItems;
  const totals = totalsForEditedTransaction(transaction, items);
  if (els.transactionEditCode) els.transactionEditCode.textContent = transaction.id;
  if (els.transactionEditOldTotal) els.transactionEditOldTotal.textContent = money(Number(transaction.grandTotal || 0));
  if (els.transactionEditNewTotal) els.transactionEditNewTotal.textContent = money(totals.grandTotal);
  if (els.transactionEditPayment) els.transactionEditPayment.value = transactionPaymentMethod(transaction);
  if (els.transactionEditItems) {
    els.transactionEditItems.innerHTML = items.length
      ? items.map((item, index) => `
        <article class="transaction-edit-row">
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <span>${escapeHtml(item.category || "Lainnya")} · ${money(item.price)}${item.customStockUsage ? ` · ${escapeHtml(customStockUsageLabel(item))}` : ""}</span>
          </div>
          <div class="transaction-edit-qty">
            <button class="qty-button" data-edit-item-decrease="${index}" type="button">-</button>
            <strong>${item.qty}</strong>
            <button class="qty-button" data-edit-item-increase="${index}" type="button">+</button>
            <button class="secondary-button compact danger-text" data-edit-item-remove="${index}" type="button">Hapus</button>
          </div>
        </article>
      `).join("")
      : `<div class="empty-state">Minimal harus ada satu item.</div>`;
  }
  if (els.transactionEditAddMenu) {
    els.transactionEditAddMenu.innerHTML = [
      `<option value="">Pilih menu</option>`,
      ...getMenu().map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)} · ${money(item.price)}</option>`),
    ].join("");
  }
}

function openTransactionEditModal(id) {
  if (!isOwner()) {
    toast("Edit struk hanya untuk Owner.");
    return;
  }
  const transaction = getHistory().find((entry) => entry.id === id);
  if (!transaction) return toast("Transaksi tidak ditemukan.");
  if (transaction.status !== "paid") return toast("Hanya transaksi sudah dibayar yang bisa dikoreksi.");
  if (isStaffDrinkTransaction(transaction)) return toast("Staff Drink belum bisa diedit lewat koreksi struk.");
  state.editingTransactionId = id;
  state.editingTransactionItems = mergeLineItems(transaction.items || []).map((item) => ({ ...item }));
  if (els.transactionEditReason) els.transactionEditReason.value = "";
  renderTransactionEditModal();
  els.transactionEditModal?.classList.add("open");
  els.transactionEditModal?.setAttribute("aria-hidden", "false");
}

function closeTransactionEditModal() {
  state.editingTransactionId = "";
  state.editingTransactionItems = [];
  els.transactionEditModal?.classList.remove("open");
  els.transactionEditModal?.setAttribute("aria-hidden", "true");
}

function changeEditingItem(index, delta) {
  const item = state.editingTransactionItems[index];
  if (!item) return;
  item.qty = Number(item.qty || 0) + delta;
  if (item.qty <= 0) state.editingTransactionItems.splice(index, 1);
  renderTransactionEditModal();
}

function addEditingMenuItem() {
  const id = els.transactionEditAddMenu?.value || "";
  const item = getMenu().find((entry) => entry.id === id);
  if (!item) return toast("Pilih menu dulu.");
  const existing = state.editingTransactionItems.find((entry) => entry.id === item.id);
  if (existing) existing.qty += 1;
  else state.editingTransactionItems.push({ ...item, qty: 1 });
  renderTransactionEditModal();
}

async function saveTransactionEdit(event) {
  event.preventDefault();
  if (!isOwner()) return toast("Edit struk hanya untuk Owner.");
  const reason = els.transactionEditReason?.value.trim();
  if (!reason) return toast("Alasan koreksi wajib diisi.");
  const history = getHistory();
  const index = history.findIndex((entry) => entry.id === state.editingTransactionId);
  if (index < 0) return toast("Transaksi tidak ditemukan.");
  const transaction = history[index];
  const items = mergeLineItems(state.editingTransactionItems).filter((item) => Number(item.qty || 0) > 0);
  if (!items.length) return toast("Transaksi harus punya minimal satu item.");
  const now = new Date().toISOString();
  const stockResult = applyStockDeltaForEdit(transaction.items || [], items, now, transaction.serviceType);
  if (stockResult.error) return toast(stockResult.error);
  const nextTotals = totalsForEditedTransaction(transaction, items);
  const selectedPayment = els.transactionEditPayment?.value || "Tunai";
  const payment = paymentReportMethods().includes(selectedPayment) ? selectedPayment : "Tunai";
  const onlinePayment = isOnlineChannel(payment);
  const paid = payment === "Tunai" ? Math.max(nextTotals.grandTotal, Number(transaction.paid || 0)) : nextTotals.grandTotal;
  const editEntry = {
    editedAt: now,
    editedBy: "Owner",
    reason,
    previousItems: mergeLineItems(transaction.items || []),
    previousGrandTotal: Number(transaction.grandTotal || 0),
    previousPayment: transaction.payment || "",
  };
  const next = {
    ...transaction,
    ...nextTotals,
    items,
    channel: onlinePayment ? payment : isOnlineChannel(transaction.channel) ? "Kasir" : transaction.channel || "Kasir",
    payment,
    paid,
    change: payment === "Tunai" ? Math.max(0, paid - nextTotals.grandTotal) : 0,
    editedAt: now,
    editedBy: "Owner",
    editReason: reason,
    editHistory: [...(Array.isArray(transaction.editHistory) ? transaction.editHistory : []), editEntry].slice(-20),
    stockSyncedAt: stockResult.changed ? now : transaction.stockSyncedAt,
    // Perbarui snapshot bahan baku agar sesuai dengan item setelah koreksi
    ingredientUsage: requiredIngredientsForItems(items, transaction.serviceType || "dine_in"),
  };
  history[index] = next;
  writeJson(storageKeys.history, history.slice(0, 2000));
  patchAnalyticsPeriodTransaction(transaction.id, next);
  await saveOfflineTransaction(
    { ...next, localId: next.id, idempotencyKey: `${next.id}-edit-${Date.now()}` },
    { syncStatus: "PENDING_SYNC", printStatus: next.printStatus || "PRINT_PENDING" },
  ).catch(() => null);
  if (navigator.onLine) {
    await Promise.allSettled([
      syncPendingTransactions({ pull: false }),
      stockResult.changed ? syncInventoryToCloud() : Promise.resolve(false),
    ]);
  }
  closeTransactionEditModal();
  renderAll();
  toast("Koreksi struk tersimpan. Laporan dan stok sudah diperbarui.");
}

async function deleteDraftOrder(id) {
  if (!id) return;
  if (!isOwner()) {
    toast("Hapus order masuk hanya untuk Owner.");
    return;
  }
  const draft = getOrderDrafts().find((entry) => entry.id === id);
  rememberDeletedTransaction(id, draft?.createdAt);
  saveOrderDrafts(getOrderDrafts().filter((entry) => entry.id !== id));
  if (navigator.onLine) {
    await deleteTransactionInSupabase(id).catch(() => queuePendingDelete("transaction", id));
    await pullTransactionsFromSupabase({ render: false }).catch(() => null);
  } else {
    queuePendingDelete("transaction", id);
  }
  renderOrders();
  renderPendingSync();
  toast(navigator.onLine ? "Order belum dibayar dihapus." : "Order dihapus lokal. Akan sync saat online.");
}

function renderOrders() {
  if (!els.orderList) return;
  const savedUnpaid = getOrderDrafts();
  const unpaid = dedupeTransactionsById(savedUnpaid);
  if (unpaid.length !== savedUnpaid.length) saveOrderDrafts(unpaid);
  const paidDate = els.paidOrderDate?.value || dateKey();
  const paidPeriodKey = `month:${paidDate.slice(0, 7)}`;
  if (state.orderStatus === "paid" && analyticsLoadFailedForPeriod(paidPeriodKey)) {
    if (els.unpaidOrderCount) els.unpaidOrderCount.textContent = unpaid.length;
    if (els.kitchenOrderCount) els.kitchenOrderCount.textContent = "-";
    if (els.paidOrderCount) els.paidOrderCount.textContent = "-";
    if (els.paidOrderDate) els.paidOrderDate.hidden = false;
    if (els.paidOrderCategoryTabs) els.paidOrderCategoryTabs.hidden = true;
    els.orderList.innerHTML = `<div class="empty-state analytics-error-state">Gagal memuat riwayat transaksi ${escapeHtml(paidDate)} dari Supabase. ${escapeHtml(state.analyticsLoadError)}</div>`;
    return;
  }
  const paidAscending = analyticsSourceForDate(paidDate)
    .filter(isPaidTransaction)
    .filter((entry) => transactionReportDate(entry) === paidDate)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const kitchen = sortTransactionsNewestFirst(
    getHistory()
      .filter(isKitchenPendingTransaction)
      .filter((entry) => transactionReportDate(entry) === paidDate)
  );
  const doneAscending = paidAscending.filter(isKitchenDoneTransaction);
  const paidDisplayCodes = paidOrderDisplayCodes(doneAscending);
  const paid = [...doneAscending].reverse();
  const paidCategories = paidOrderCategories(doneAscending);
  if (!paidCategories.includes(state.paidOrderCategory)) state.paidOrderCategory = "Semua";
  const paidByCategory = paid.filter((transaction) => orderMatchesPaidCategory(transaction, state.paidOrderCategory));
  if (els.unpaidOrderCount) els.unpaidOrderCount.textContent = unpaid.length;
  if (els.kitchenOrderCount) els.kitchenOrderCount.textContent = kitchen.length;
  if (els.paidOrderCount) els.paidOrderCount.textContent = doneAscending.length;
  // Update nav sidebar badge untuk Diproses
  const navKitchenBadge = document.querySelector("#navKitchenBadge");
  if (navKitchenBadge) {
    navKitchenBadge.textContent = kitchen.length;
    navKitchenBadge.hidden = kitchen.length === 0;
  }
  if (els.paidOrderDate) els.paidOrderDate.hidden = state.orderStatus !== "paid";
  if (els.paidOrderCategoryTabs) {
    els.paidOrderCategoryTabs.hidden = state.orderStatus !== "paid";
    els.paidOrderCategoryTabs.innerHTML = state.orderStatus === "paid"
      ? paidCategories
          .map((category) => `<button class="${category === state.paidOrderCategory ? "active" : ""}" data-paid-order-category="${category}" type="button">${category}</button>`)
          .join("")
      : "";
  }

  const unpaidIds = new Set(unpaid.map((entry) => entry.id));
  state.selectedDraftIds = (Array.isArray(state.selectedDraftIds) ? state.selectedDraftIds : []).filter((id) => unpaidIds.has(id));
  const selectedSet = new Set(state.selectedDraftIds);
  renderBatchPayBar(unpaid);

  const list = state.orderStatus === "paid" ? paidByCategory : state.orderStatus === "kitchen" ? kitchen : unpaid;
  els.orderList.innerHTML = list.length
    ? state.orderStatus === "paid"
      ? list.slice(0, 80).map((transaction) => orderCard(transaction, state.orderStatus, paidDisplayCodes.get(transaction.id))).join("")
      : state.orderStatus === "unpaid"
        ? list.slice(0, 80).map((transaction) => orderCard(transaction, "unpaid", "", { allowBatchSelect: unpaid.length >= 2, selected: selectedSet.has(transaction.id) })).join("")
        : list.slice(0, 80).map((transaction) => orderCard(transaction, state.orderStatus)).join("")
    : `<div class="empty-state order-empty-state">${
        state.orderStatus === "paid"
          ? `<i class="ph ph-check-circle order-empty-icon" aria-hidden="true"></i><p class="cart-empty-title">Belum ada order selesai</p><p class="cart-empty-hint">${state.paidOrderCategory !== "Semua" ? `Kategori "${state.paidOrderCategory}" ` : ""}Hari ini belum ada transaksi selesai — atau coba pilih tanggal lain.</p>`
          : state.orderStatus === "kitchen"
            ? `<i class="ph ph-cooking-pot order-empty-icon" aria-hidden="true"></i><p class="cart-empty-title">Belum ada order diproses</p><p class="cart-empty-hint">Order yang sudah dibayar akan muncul di sini untuk disiapkan.</p>`
            : `<i class="ph ph-receipt order-empty-icon" aria-hidden="true"></i><p class="cart-empty-title">Belum ada order menunggu</p><p class="cart-empty-hint">Mulai transaksi dari tab Kasir — pilih menu dan tekan Proses Pesanan.</p>`
      }</div>`;
}

function getSelectedUnpaidDrafts(unpaidList = null) {
  const unpaid = Array.isArray(unpaidList) ? unpaidList : dedupeTransactionsById(getOrderDrafts());
  const selectedSet = new Set(state.selectedDraftIds || []);
  return unpaid.filter((entry) => selectedSet.has(entry.id));
}

function batchPaymentTotals(drafts = []) {
  return drafts.reduce(
    (acc, draft) => {
      const items = mergeLineItems(draft.items || []);
      const computedSubtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
      const subtotal = Number(draft.subtotal || computedSubtotal || 0);
      const discountTotal = Number(draft.discountTotal || 0);
      const grandTotal = Number(draft.grandTotal ?? Math.max(0, subtotal - discountTotal));
      acc.subtotal += subtotal;
      acc.discountTotal += discountTotal;
      acc.grandTotal += grandTotal;
      return acc;
    },
    { subtotal: 0, discountTotal: 0, grandTotal: 0 },
  );
}

function renderBatchPayBar(unpaid = []) {
  if (!els.batchPayBar) return;
  const visible = state.orderStatus === "unpaid" && unpaid.length >= 2;
  els.batchPayBar.hidden = !visible;
  if (!visible) return;
  const selected = getSelectedUnpaidDrafts(unpaid);
  const { grandTotal } = batchPaymentTotals(selected);
  if (els.batchSelectAllBtn) {
    const allSelected = selected.length === unpaid.length && unpaid.length > 0;
    els.batchSelectAllBtn.textContent = allSelected ? "Batal Pilih Semua" : "Pilih Semua";
  }
  if (els.batchClearSelectionBtn) {
    els.batchClearSelectionBtn.hidden = selected.length === 0;
  }
  if (els.batchPaySummary) {
    if (selected.length === 0) {
      els.batchPaySummary.textContent = "Pilih minimal 2 order untuk gabung bayar";
    } else if (selected.length === 1) {
      els.batchPaySummary.textContent = `1 order dipilih (${money(grandTotal)}) · Pilih 1 lagi untuk gabung`;
    } else {
      els.batchPaySummary.textContent = `${selected.length} order dipilih · Total ${money(grandTotal)}`;
    }
  }
  if (els.openBatchPayModalBtn) {
    els.openBatchPayModalBtn.disabled = selected.length < 2;
  }
}

function toggleDraftSelection(id, checked) {
  if (!id) return;
  const set = new Set(state.selectedDraftIds || []);
  const shouldSelect = typeof checked === "boolean" ? checked : !set.has(id);
  if (shouldSelect) set.add(id);
  else set.delete(id);
  state.selectedDraftIds = [...set];
  const card = els.orderList?.querySelector(`[data-draft-card="${CSS.escape(id)}"]`);
  if (card) card.classList.toggle("is-selected", shouldSelect);
  renderBatchPayBar(dedupeTransactionsById(getOrderDrafts()));
}

function toggleSelectAllDrafts() {
  const unpaid = dedupeTransactionsById(getOrderDrafts());
  if (state.selectedDraftIds.length === unpaid.length) {
    state.selectedDraftIds = [];
  } else {
    state.selectedDraftIds = unpaid.map((entry) => entry.id);
  }
  renderOrders();
}

function clearDraftSelection() {
  state.selectedDraftIds = [];
  renderOrders();
}

function syncBatchQuickCashActiveState() {
  if (!els.batchQuickCashRow) return;
  const paid = parseRupiah(els.batchPaidAmount?.value || "");
  const { grandTotal } = batchPaymentTotals(getSelectedUnpaidDrafts());
  els.batchQuickCashRow.querySelectorAll(".quick-cash-btn").forEach((btn) => {
    const target = btn.dataset.batchQuickCash;
    const isActive = target === "exact" ? (paid > 0 && paid === grandTotal) : (paid > 0 && paid === Number(target));
    btn.classList.toggle("active", isActive);
  });
}

function updateBatchChange() {
  const paid = parseRupiah(els.batchPaidAmount?.value || "");
  const { grandTotal } = batchPaymentTotals(getSelectedUnpaidDrafts());
  if (els.batchChangeDue) {
    els.batchChangeDue.textContent = money(Math.max(0, paid - grandTotal));
  }
  if (els.batchPaidAmountPreview) {
    els.batchPaidAmountPreview.textContent = paid > 0 ? money(paid) : "";
  }
  syncBatchQuickCashActiveState();
}

function syncBatchPaymentUi() {
  const method = state.batchPayment || "Tunai";
  const { grandTotal } = batchPaymentTotals(getSelectedUnpaidDrafts());
  els.batchPaymentMethods?.querySelectorAll("button[data-batch-payment]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.batchPayment === method);
  });
  if (els.batchQuickCashRow) {
    els.batchQuickCashRow.hidden = method !== "Tunai";
  }
  if (els.batchPaidAmount) {
    els.batchPaidAmount.readOnly = method !== "Tunai";
    if (method !== "Tunai") {
      els.batchPaidAmount.value = grandTotal;
    }
  }
  updateBatchChange();
}

function openBatchPayModal() {
  const selected = getSelectedUnpaidDrafts();
  if (selected.length < 2) {
    toast("Pilih minimal 2 order belum dibayar untuk gabung pembayaran.", "warning");
    return;
  }
  state.batchPayment = "Tunai";
  const totalsObj = batchPaymentTotals(selected);
  if (els.batchModalOrdersHeading) {
    els.batchModalOrdersHeading.textContent = `Order Terpilih (${selected.length})`;
  }
  if (els.batchModalOrderList) {
    els.batchModalOrderList.innerHTML = selected
      .map((draft) => {
        const code = draft.orderCode || draft.id;
        const items = mergeLineItems(draft.items || []);
        const serviceLabel = draft.serviceType === "take_away" ? "Take Away" : "Dine In";
        return `
          <article class="batch-order-group">
            <div class="batch-order-group__head">
              <strong>${escapeHtml(code)} · ${escapeHtml(draft.customer || "Teman Migi")}</strong>
              <strong>${money(draft.grandTotal)}</strong>
            </div>
            <div class="batch-order-group__meta">${serviceLabel} · ${new Date(draft.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</div>
            <div class="batch-order-group__items">
              ${items.map((item) => `<div class="batch-order-group__item"><span>${item.qty}x ${escapeHtml(item.name)}</span><span>${money(Number(item.price || 0) * Number(item.qty || 0))}</span></div>`).join("")}
              ${Number(draft.discountTotal || 0) > 0 ? `<div class="batch-order-group__discount"><span>Diskon${draft.discountNote ? ` (${escapeHtml(draft.discountNote)})` : ""}</span><span>-${money(draft.discountTotal)}</span></div>` : ""}
            </div>
          </article>
        `;
      })
      .join("");
  }
  if (els.batchSubtotal) els.batchSubtotal.textContent = money(totalsObj.subtotal);
  if (els.batchDiscountLine) els.batchDiscountLine.hidden = totalsObj.discountTotal <= 0;
  if (els.batchDiscountTotal) els.batchDiscountTotal.textContent = `-${money(totalsObj.discountTotal)}`;
  if (els.batchGrandTotal) els.batchGrandTotal.textContent = money(totalsObj.grandTotal);
  if (els.batchPaidAmount) {
    els.batchPaidAmount.value = totalsObj.grandTotal;
    els.batchPaidAmount.removeAttribute("aria-invalid");
  }
  if (els.batchWifiLine) {
    els.batchWifiLine.hidden = !canPrintWifiReceipt();
  }
  if (els.batchWifiReceipt) {
    els.batchWifiReceipt.checked = false;
  }
  if (els.submitBatchPayBtn) {
    els.submitBatchPayBtn.disabled = false;
    els.submitBatchPayBtn.textContent = els.submitBatchPayBtn.dataset.idleText || "Bayar & Cetak Gabungan";
  }
  syncBatchPaymentUi();
  els.batchPayModal?.classList.add("open");
  els.batchPayModal?.setAttribute("aria-hidden", "false");
}

function closeBatchPayModal() {
  if (!els.batchPayModal) return;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = prefersReduced ? 0 : 200;
  els.batchPayModal.classList.add("is-closing");
  setTimeout(() => {
    els.batchPayModal.classList.remove("open", "is-closing");
    els.batchPayModal.setAttribute("aria-hidden", "true");
  }, delay);
}

function validateStockForDrafts(drafts = []) {
  const inventory = getInventory();
  const totalRequired = {};
  drafts.forEach((draft) => {
    const req = requiredIngredientsForItems(mergeLineItems(draft.items || []), draft.serviceType || "dine_in");
    Object.entries(req).forEach(([ingredientId, qty]) => {
      totalRequired[ingredientId] = (totalRequired[ingredientId] || 0) + Number(qty || 0);
    });
  });
  const missing = Object.entries(totalRequired).find(([ingredientId, qty]) => Number(inventory[ingredientId]?.stock || 0) < qty);
  if (!missing) return true;
  const [ingredientId, qty] = missing;
  const ingredient = inventory[ingredientId];
  toast(`Stok bahan ${ingredient?.name || "baku"} tidak cukup untuk gabungan order. Butuh ${qty.toLocaleString("id-ID")} ${ingredient?.unit || ""}, tersedia ${Number(ingredient?.stock || 0).toLocaleString("id-ID")}.`, "error");
  return false;
}

async function submitBatchPayment(event) {
  event.preventDefault();
  if (state.orderProcessing) return;
  const selected = getSelectedUnpaidDrafts();
  if (selected.length < 2) {
    toast("Pilih minimal 2 order belum dibayar.", "warning");
    closeBatchPayModal();
    return;
  }
  if (!validateStockForDrafts(selected)) return;
  if (!ensurePrinterReadyForOrderPrint()) return;

  const totalsObj = batchPaymentTotals(selected);
  const method = state.batchPayment || "Tunai";
  const paidInput = method === "Tunai" ? parseRupiah(els.batchPaidAmount?.value || "") : totalsObj.grandTotal;
  if (method === "Tunai" && paidInput < totalsObj.grandTotal) {
    toast("Nominal tunai belum cukup. Isi jumlah yang diterima dari pelanggan.", "error");
    if (els.batchPaidAmount) {
      els.batchPaidAmount.setAttribute("aria-invalid", "true");
      els.batchPaidAmount.focus();
      els.batchPaidAmount.addEventListener("input", () => els.batchPaidAmount.removeAttribute("aria-invalid"), { once: true });
    }
    return;
  }

  setOrderProcessing(true, "Memproses...");
  if (els.submitBatchPayBtn) {
    els.submitBatchPayBtn.disabled = true;
    els.submitBatchPayBtn.textContent = "Mencetak...";
  }
  try {
    closeBatchPayModal();
    const now = new Date();
    const nowIso = now.toISOString();
    const batchPaymentId = `BATCH-${Date.now().toString(36).toUpperCase()}`;
    const settledTransactions = [];
    let anyStockChanged = false;
    const history = getHistory();

    for (const draft of selected) {
      const items = mergeLineItems(draft.items || []);
      const computedSubtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
      const subtotal = Number(draft.subtotal || computedSubtotal || 0);
      const discountTotal = Number(draft.discountTotal || 0);
      const grandTotal = Number(draft.grandTotal ?? Math.max(0, subtotal - discountTotal));
      const serviceType = draft.serviceType || "dine_in";
      const settled = {
        ...draft,
        items,
        subtotal,
        originalTotal: Number(draft.originalTotal || subtotal),
        discountTotal,
        grandTotal,
        updatedAt: nowIso,
        status: "paid",
        kitchenStatus: "pending",
        kitchenCompletedAt: "",
        employee: activeEmployeeName(),
        employeeId: activeEmployeeId(),
        dutyRole: currentDutyRole(),
        payment: method,
        paid: grandTotal,
        change: 0,
        batchPaymentId,
        printWifiQr: false,
        ingredientUsage: requiredIngredientsForItems(items, serviceType),
      };
      if (settled.sendToBooth && !settled.boothCode) {
        settled.boothCode = createBoothQueue(settled);
      }
      clearPendingDelete("transaction", settled.id);
      const stockChanged = deductStockForTransaction(settled);
      if (stockChanged) {
        settled.stockSyncedAt = nowIso;
        anyStockChanged = true;
      }
      history.unshift(settled);
      settledTransactions.push(settled);
      await saveOfflineTransaction({
        ...settled,
        localId: settled.id,
        idempotencyKey: `${settled.id}-paid`,
        syncStatus: "PENDING_SYNC",
        printStatus: "PRINT_PENDING",
      }).catch(() => null);
    }

    writeJson(storageKeys.history, history.slice(0, 2000));
    const settledIds = new Set(settledTransactions.map((tx) => tx.id));
    saveOrderDrafts(getOrderDrafts().filter((entry) => !settledIds.has(entry.id)));
    state.selectedDraftIds = [];

    // Bangun 1 struk rekap gabungan untuk dicetak ke pelanggan
    const batchOrderCodes = settledTransactions.map((tx) => tx.orderCode || tx.id);
    const uniqueCustomers = [...new Set(
      settledTransactions
        .map((tx) => String(tx.customer || "").trim())
        .filter((name) => name && name !== "Teman Migi" && name !== "Walk-in"),
    )];
    const serviceTypes = new Set(settledTransactions.map((tx) => tx.serviceType || "dine_in"));
    const combinedServiceType = serviceTypes.size === 1 ? [...serviceTypes][0] : "mixed";
    const summaryReceiptTx = {
      id: batchPaymentId,
      isBatchSummary: true,
      batchOrderCodes,
      orderCode: batchOrderCodes.length <= 3 ? batchOrderCodes.join(", ") : `${batchOrderCodes.slice(0, 2).join(", ")} +${batchOrderCodes.length - 2}`,
      createdAt: nowIso,
      customer: uniqueCustomers.length ? uniqueCustomers.join(", ") : "Teman Migi",
      table: `GABUNG (${settledTransactions.length} order)`,
      shift: currentShiftName(now),
      channel: "Kasir",
      status: "paid",
      employee: activeEmployeeName(),
      employeeId: activeEmployeeId(),
      orderType: "normal",
      serviceType: combinedServiceType,
      isStaffDrink: false,
      discountTotal: totalsObj.discountTotal,
      discountNote: totalsObj.discountTotal > 0 ? "Gabungan diskon order" : "",
      subtotal: totalsObj.subtotal,
      originalTotal: totalsObj.subtotal,
      grandTotal: totalsObj.grandTotal,
      payment: method,
      paid: paidInput,
      change: method === "Tunai" ? Math.max(0, paidInput - totalsObj.grandTotal) : 0,
      printWifiQr: Boolean(els.batchWifiReceipt?.checked) && canPrintWifiReceipt(),
      boothPackage: "none",
      boothCode: "",
      items: mergeLineItems(settledTransactions.flatMap((tx) => tx.items || [])),
    };

    const printed = await printReceipt(summaryReceiptTx, "paid");
    const printStatus = printed ? "PRINTED" : "PRINT_FAILED";
    for (const tx of settledTransactions) {
      tx.printStatus = printStatus;
      patchLocalHistoryTransaction(tx.id, { printStatus });
      await updateOfflineTransaction(tx.id, { printStatus }).catch(() => null);
    }

    renderAll();
    syncPendingTransactions();
    if (anyStockChanged) syncInventoryToCloud().catch(() => null);

    setActiveView("orders");
    state.orderStatus = "kitchen";
    els.orderStatusTabs?.querySelectorAll("button[data-order-status]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.orderStatus === "kitchen");
    });
    renderOrders();

    if (printed) {
      toast(`${settledTransactions.length} order berhasil dibayar gabungan (${money(totalsObj.grandTotal)})! ☕`, "success");
    } else {
      toast(`${settledTransactions.length} order lunas tersimpan. Sambungkan printer untuk cetak ulang.`, "warning");
    }
    completeDeferredShiftLogout();
  } catch (err) {
    console.error("submitBatchPayment error:", err);
    toast("Terjadi kesalahan saat memproses pembayaran gabungan.", "error");
  } finally {
    setOrderProcessing(false);
    if (els.submitBatchPayBtn) {
      els.submitBatchPayBtn.disabled = false;
      els.submitBatchPayBtn.textContent = els.submitBatchPayBtn.dataset.idleText || "Bayar & Cetak Gabungan";
    }
  }
}

async function renderPendingSync() {
  if (!els.pendingSyncList && !els.pendingSyncCount && !els.connectionStatus) return;
  let pending = [];
  try {
    pending = await pendingOfflineTransactions();
  } catch {
    pending = [];
  }
  state.pendingSyncCount = pending.length;

  const online = navigator.onLine;
  if (els.connectionStatus) {
    els.connectionStatus.textContent = online ? (pending.length ? "Sync pending" : "Online") : "Offline";
    els.connectionStatus.dataset.status = online ? (pending.length ? "pending" : "online") : "offline";
  }
  if (els.pendingSyncCount) els.pendingSyncCount.textContent = `${pending.length} pending`;
  renderEmployeeControls();
  if (els.pendingSyncList) {
    els.pendingSyncList.innerHTML = pending.length
      ? pending
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .map(
            (entry) => `
              <article class="history-card">
                <div>
                  <strong>${entry.id} · ${money(entry.grandTotal || 0)}</strong>
                  <p>${new Date(entry.createdAt).toLocaleString("id-ID")} · ${entry.syncStatus} · ${entry.printStatus}</p>
                  ${entry.lastSyncError ? `<p class="danger-text">${escapeHtml(entry.lastSyncError)}</p>` : ""}
                  <p>${entry.items ? mergeLineItems(entry.items).map((item) => `${item.qty}x ${item.name}`).join(", ") : "-"}</p>
                </div>
                <div class="history-actions">
                  <button class="secondary-button compact" data-reprint-offline="${entry.localId}" type="button">Print Ulang</button>
                </div>
              </article>
            `,
          )
          .join("")
      : `<div class="empty-state">Tidak ada transaksi pending sync.</div>`;
  }
}

async function recoverAndSyncAllLocalTransactions({ interactive = true } = {}) {
  if (!navigator.onLine) {
    if (interactive) window.alert("Perangkat kasir harus terhubung ke internet (WiFi/Data) untuk menyinkronkan data.");
    return { success: false, error: "Offline" };
  }

  if (interactive) toast("Membaca memori transaksi lokal tablet...");

  let offlineList = [];
  try {
    offlineList = await getOfflineTransactions();
  } catch (e) {
    console.error("Gagal membaca offlineStore:", e);
  }

  const localHistory = getHistory();
  const drafts = getOrderDrafts();

  const map = new Map();
  [...offlineList, ...localHistory, ...drafts].forEach((item) => {
    if (item && (item.id || item.localId)) {
      const id = String(item.id || item.localId);
      map.set(id, preferredTransaction(map.get(id), item));
    }
  });

  const allTx = [...map.values()];
  if (allTx.length === 0) {
    if (interactive) window.alert("Tidak ada riwayat transaksi lokal yang tersimpan di browser ini.");
    return { success: true, count: 0 };
  }

  if (interactive) toast(`Menyinkronkan ${allTx.length} transaksi lokal ke Cloud...`);

  let synced = 0;
  let failed = 0;

  for (const tx of allTx) {
    try {
      const response = await fetchWithTimeout("/api/supabase", {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
          "Idempotency-Key": tx.idempotencyKey || tx.localId || tx.id,
        },
        body: JSON.stringify({ action: "sync-transaction", transaction: tx }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result?.success !== false) {
        synced++;
        await updateOfflineTransaction(tx.localId || tx.id, {
          syncStatus: "SYNCED",
          syncedAt: new Date().toISOString(),
          lastSyncError: "",
        }).catch(() => null);
      } else {
        failed++;
      }
    } catch (err) {
      console.warn("Gagal kirim tx ke Supabase:", tx.id, err);
      failed++;
    }
  }

  // Backup otomatis ke JSON file jika interactive
  if (interactive && allTx.length > 0) {
    try {
      const blob = new Blob([JSON.stringify(allTx, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `backup-transaksi-migi-${dateKey()}.json`;
      a.click();
    } catch {
      // Abaikan error download jika browser membatasi
    }
  }

  await pullTransactionsFromSupabase({ render: true }).catch(() => null);
  renderAll();
  renderPendingSync();

  if (interactive) {
    window.alert(`Hasil Pemulihan Data:\n- Berhasil dikirim ke Server: ${synced} transaksi\n- Gagal: ${failed}\n\nFile cadangan (backup JSON) telah didownload ke perangkat.`);
  }

  return { success: true, synced, failed };
}

async function syncPendingTransactions({ pull = true } = {}) {
  if (!navigator.onLine) {
    renderPendingSync();
    return;
  }

  const pending = await pendingOfflineTransactions().catch(() => []);
  for (const transaction of pending) {
    let synced = false;
    for (let attempt = 0; attempt < 3 && !synced; attempt++) {
      try {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 1000 * attempt));
        const response = await fetchWithTimeout("/api/supabase", {
          method: "POST",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
            "Idempotency-Key": transaction.idempotencyKey || transaction.localId,
          },
          body: JSON.stringify({ action: "sync-transaction", transaction }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result?.success === false) throw new Error(result?.error || `Sync gagal: ${response.status}`);
        await updateOfflineTransaction(transaction.localId, {
          syncStatus: "SYNCED",
          syncedAt: new Date().toISOString(),
          lastSyncError: "",
        });
        synced = true;
      } catch (error) {
        if (attempt >= 2) {
          await updateOfflineTransaction(transaction.localId, {
            syncStatus: "PENDING_SYNC",
            lastSyncAttemptAt: new Date().toISOString(),
            lastSyncError: error.message || "Sync transaksi gagal.",
          }).catch(() => null);
        }
      }
    }
  }
  renderPendingSync();
  if (pull) await pullTransactionsFromSupabase({ render: true });
}

function authToken() {
  return getAuth()?.token || state.pendingLogin?.token || "";
}

function authHeaders() {
  const token = authToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function postCloudJson(url, payload) {
  const response = await fetchWithTimeout(url, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok || data?.success === false) {
    throw new Error(data?.error || `Cloud sync gagal: ${response.status}`);
  }
  return data;
}

async function postSupabaseAction(action, payload = {}) {
  const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:" || !window.location.hostname;
  if (isLocal) {
    console.log("[DEV MOCK] postSupabaseAction:", action, payload);
    if (action === "login") {
      const username = String(payload.username || "").toLowerCase();
      if (username === "owner") {
        return { role: "owner", token: "mock-owner-token" };
      }
      return { role: "cashier", token: "mock-cashier-token" };
    }
    if (action === "bootstrap-data") {
      // Dev mock: baca dari localStorage agar sinkron dengan data lokal (termasuk tambah/hapus crew)
      const localEmployees = readJson(storageKeys.employees, []);
      const mockDefaults = ["Fanni", "Robi", "Migi Admin"];
      const names = localEmployees.length ? localEmployees : mockDefaults;
      return {
        employees: names.map((name, i) => ({ id: `e${i + 1}`, name, status: "active" })),
        settingsFound: true,
        settings: {}
      };
    }
    if (action === "add-employee") {
      // Dev mock: simpan ke localStorage agar nama baru muncul di roster
      const name = String(payload.name || "").trim();
      if (name) {
        const current = readJson(storageKeys.employees, []);
        if (!current.includes(name)) writeJson(storageKeys.employees, [...current, name]);
      }
      return { success: true };
    }
    if (action === "device-presence") {
      return { activeDevice: null };
    }
    if (action === "get-view-count") {
      return { success: true, count: 42 }; // mock: 42 pengunjung
    }
    return { success: true };
  }
  return postCloudJson("/api/supabase", { action, ...payload });
}

async function syncHistoryToCloud() {
  // Hanya sync transaksi yang belum tersinkron ke Supabase,
  // bukan semua history — mencegah ribuan request berulang.
  if (!navigator.onLine) return;
  await syncPendingTransactions({ pull: false });
}

async function syncCashflowToCloud() {
  if (!navigator.onLine) return;
  const expenses = getCashflowExpenses();
  if (expenses.length) await postSupabaseAction("sync-cashflow", { expenses });
}

async function syncInventoryToCloud() {
  if (!navigator.onLine) return;
  const inventory = getInventory();
  if (!hasDirtyInventory()) return false;
  await postSupabaseAction("sync-inventory", { inventory });
  clearInventoryDirty();
  return true;
}

async function pullInventoryFromSupabase({ render = false } = {}) {
  if (!navigator.onLine || !isLoggedIn()) return false;
  try {
    const result = await postSupabaseAction("get-inventory");
    if (result?.success && result.inventory && typeof result.inventory === "object") {
      const applied = applyCloudInventory(result.inventory);
      if (applied && render) {
        renderInventory();
        renderRecipeOptions();
      }
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function pullCashflowFromSupabase({ render = false } = {}) {
  if (!navigator.onLine || !isLoggedIn()) return false;
  try {
    const result = await postSupabaseAction("get-cashflow");
    if (result?.success && Array.isArray(result.cashflowExpenses)) {
      const nextSlice = result.cashflowExpenses.slice(0, 2000);
      const prevRaw = _jsonCache.get(storageKeys.cashflowExpenses)?.raw ?? localStorage.getItem(storageKeys.cashflowExpenses);
      writeJson(storageKeys.cashflowExpenses, nextSlice);
      const nextRaw = _jsonCache.get(storageKeys.cashflowExpenses)?.raw ?? localStorage.getItem(storageKeys.cashflowExpenses);
      const changed = prevRaw !== nextRaw;
      if (render && changed) renderCashflow();
      return { synced: true, changed };
    }
  } catch {
    return false;
  }
  return false;
}

async function addEmployeeInCloud(name) {
  if (!navigator.onLine) throw new Error("Koneksi internet diperlukan.");
  return postSupabaseAction("add-employee", { name });
}

async function deleteEmployeeInCloud(name) {
  if (!navigator.onLine) return false;
  await postSupabaseAction("delete-employee", { name });
  return true;
}

async function deleteInventoryInCloud(id) {
  if (!navigator.onLine) return false;
  await postSupabaseAction("delete-inventory", { id });
  return true;
}

async function deleteCashflowInCloud(id) {
  if (!navigator.onLine) return false;
  await postSupabaseAction("delete-cashflow", { id });
  return true;
}

function isMenuSafeToSync() {
  // Jangan push ke cloud jika menu yang ada di localStorage
  // identik dengan defaultMenu — artinya data cloud belum sempat di-pull,
  // dan push ini akan menimpa menu asli di Supabase dengan data default.
  const current = readJson(storageKeys.menu, null);
  if (!current || !current.length) return false; // belum ada data sama sekali
  if (current.length !== defaultMenu.length) return true; // ukuran berbeda = sudah dikustomisasi
  const defaultMap = new Map(defaultMenu.map((i) => [i.id, i]));
  const allDefault = current.every((item) => {
    const def = defaultMap.get(item.id);
    if (!def) return false;
    return (
      item.name === def.name &&
      item.category === def.category &&
      Number(item.price) === Number(def.price) &&
      (item.active !== false) === (def.active !== false) &&
      (item.printLabel !== false) === (def.printLabel !== false) &&
      Boolean(item.image) === Boolean(def.image)
    );
  });
  return !allDefault; // aman jika ada item yang bukan dari defaultMenu atau sudah diubah
}

async function syncMenuToCloud({ force = false } = {}) {
  if (!navigator.onLine || !isLoggedIn()) return false;
  if (!force && !hasDirtySettings()) return false;
  if (!isMenuSafeToSync()) return false;
  await postSupabaseAction("sync-menu", {
    menu: getMenu(),
    menuUpdatedAt: getMenuUpdatedAt(),
    recipes: getRecipes(),
  });
  clearSettingsDirty();
  return true;
}

async function syncSettingsToCloud({ force = false } = {}) {
  if (!navigator.onLine || !isLoggedIn()) return false;
  if (!isOwner()) {
    // Role Crew/Kasir hanya sync ke cloud jika ada perubahan menu/resep lokal (dirty)
    if (!hasDirtySettings()) return false;
    return syncMenuToCloud({ force: true });
  }
  if (!force && !hasDirtySettings()) return false;
  // Guard: jangan timpa cloud dengan defaultMenu saat localStorage belum ter-load dari cloud
  if (!isMenuSafeToSync()) return false;
  await postSupabaseAction("sync-settings", { settings: getSettingsPayload() });
  clearSettingsDirty();
  return true;
}

async function pullSettingsFromSupabase({ render = false, force = false } = {}) {
  if (!navigator.onLine) return false;
  // Jika ada perubahan lokal yang belum dikirim ke cloud (dirty),
  // jangan overwrite dengan data cloud yang mungkin sudah ketinggalan.
  // Kecuali caller secara eksplisit memaksa dengan force: true.
  if (!force && hasDirtySettings()) return false;
  const result = await postSupabaseAction("get-settings");
  if (!result?.success) throw new Error(result?.error || "Pull setting gagal.");
  if (result.found && result.settings) {
    applyCloudSettings(result.settings);
    clearSettingsDirty();
    enforceCurrentEmployeeAvailability();
    if (render) renderAll();
  } else if (isOwner() && !result.found) {
    await syncSettingsToCloud({ force: true });
  }
  return true;
}

function sortTransactionsNewestFirst(transactions = []) {
  return [...transactions].sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0));
}

function cacheCloudTransactions(transactions = [], localPending = []) {
  const list = Array.isArray(transactions) ? transactions : [];
  const pendingDeletes = new Set(getPendingDeletes().filter((entry) => entry.type === "transaction").map((entry) => entry.id));
  const deletedTransactions = new Set(getDeletedTransactionTombstones().map((entry) => entry.id));
  const blockedIds = new Set([...pendingDeletes, ...deletedTransactions]);
  const byId = new Map();

  const merge = (entry) => {
    if (!entry?.id || blockedIds.has(entry.id)) return;
    byId.set(entry.id, preferredTransaction(byId.get(entry.id), entry));
  };

  list.forEach(merge);
  getHistory().forEach(merge);
  (Array.isArray(localPending) ? localPending : []).forEach(merge);
  getOrderDrafts().forEach(merge);

  const merged = sortTransactionsNewestFirst([...byId.values()]);
  const unpaid = merged.filter(isUnpaidTransaction).map((entry) => ({ ...entry, status: "unpaid", payment: entry.payment || "Bill" }));
  const paid = merged.filter(isPaidTransaction);

  const prevHistoryRaw = _jsonCache.get(storageKeys.history)?.raw ?? localStorage.getItem(storageKeys.history);
  const prevDraftsRaw = _jsonCache.get(storageKeys.orderDrafts)?.raw ?? localStorage.getItem(storageKeys.orderDrafts);

  writeJson(storageKeys.history, paid.slice(0, 2000));
  saveOrderDrafts(unpaid.slice(0, 200));

  const nextHistoryRaw = _jsonCache.get(storageKeys.history)?.raw ?? localStorage.getItem(storageKeys.history);
  const nextDraftsRaw = _jsonCache.get(storageKeys.orderDrafts)?.raw ?? localStorage.getItem(storageKeys.orderDrafts);
  const changed = prevHistoryRaw !== nextHistoryRaw || prevDraftsRaw !== nextDraftsRaw;

  if (changed) updateAutoBestSellers();
  return changed;
}

async function cacheCloudTransactionsWithPending(transactions = []) {
  const pending = await pendingOfflineTransactions().catch(() => []);
  return cacheCloudTransactions(transactions, pending);
}

async function pullTransactionsFromSupabase({ render = true, limit } = {}) {
  if (!navigator.onLine) return false;
  const payload = limit ? { limit } : {};
  const result = await postSupabaseAction("get-transactions", payload);
  if (!result?.success || !Array.isArray(result.transactions)) {
    throw new Error(result?.error || "Pull transaksi gagal.");
  }
  if (Array.isArray(result.deletedTransactions)) mergeDeletedTransactionTombstones(result.deletedTransactions);
  const changed = await cacheCloudTransactionsWithPending(result.transactions);
  if (render) {
    renderHistory();
    renderOrders();
    renderCashflow();
    renderAnalytics();
  }
  return { synced: true, changed };
}

async function deleteTransactionInSupabase(id) {
  await postSupabaseAction("delete-transaction", { id });
}

async function processPendingDeletes() {
  if (!navigator.onLine) return;
  const pending = getPendingDeletes();
  const remaining = [];

  for (const entry of pending) {
    try {
      if (entry.type === "transaction") await deleteTransactionInSupabase(entry.id);
    } catch {
      remaining.push(entry);
    }
  }

  savePendingDeletes(remaining);
}

async function loadCloudData() {
  if (!navigator.onLine) return false;
  const data = await postSupabaseAction("bootstrap-data");
  if (!data?.success) throw new Error(data?.error || "Load data cloud gagal.");

  if (Array.isArray(data.deletedTransactions)) mergeDeletedTransactionTombstones(data.deletedTransactions);
  if (Array.isArray(data.history)) await cacheCloudTransactionsWithPending(data.history);
  if (Array.isArray(data.cashflowExpenses)) writeJson(storageKeys.cashflowExpenses, data.cashflowExpenses.slice(0, 2000));
  if (data.inventory && typeof data.inventory === "object") applyCloudInventory(data.inventory);
  if (data.settingsFound && data.settings) {
    const wasDirty = hasDirtySettings();
    applyCloudSettings(data.settings);
    if (!wasDirty) clearSettingsDirty();
    enforceCurrentEmployeeAvailability();
  } else if (isOwner() && !data.settingsFound) {
    await syncSettingsToCloud({ force: true }).catch(() => null);
  }
  // Apply employees dari tabel SETELAH settings agar roster tabel selalu menang
  // atas daftar lama yang mungkin tersimpan di settings.employees
  if (Array.isArray(data.employees)) applyCloudEmployeeRoster(data.employees);
  return true;
}

let cloudSyncPromise = null;

async function syncCloudData({ refresh = true } = {}) {
  if (!navigator.onLine || !isLoggedIn()) return;
  if (cloudSyncPromise) return cloudSyncPromise;

  cloudSyncPromise = (async () => {
    if (refresh) {
      await loadCloudData().catch(() => null);
      await ensureJuneRecoveryImported().catch(() => null);
      await pullTransactionsFromSupabase({ render: true }).catch(() => null);
      renderAll();
    }
    await Promise.allSettled([
      processPendingDeletes(),
      syncPendingTransactions(),
      syncCashflowToCloud(),
      syncInventoryToCloud(),
      syncSettingsToCloud(),
    ]);
  })()
    .catch(() => null)
    .finally(() => {
      cloudSyncPromise = null;
      renderPendingSync();
    });

  return cloudSyncPromise;
}

async function refreshOnlineData({ render = true } = {}) {
  if (!navigator.onLine || !isLoggedIn()) return false;
  await processPendingDeletes().catch(() => null);
  await syncPendingTransactions({ pull: false }).catch(() => null);
  await syncInventoryToCloud().catch(() => null);
  await syncSettingsToCloud().catch(() => null);
  await loadCloudData().catch(() => null);
  await ensureJuneRecoveryImported().catch(() => null);
  await pullTransactionsFromSupabase({ render: false }).catch(() => null);
  await pullSettingsFromSupabase({ render: false }).catch(() => null);
  if (render) {
    renderAll();
    renderEmployeeControls();
  }
  return true;
}

async function updateDevicePresence() {
  if (!navigator.onLine || !isLoggedIn()) return;
  const auth = getAuth();
  const employee = auth?.employee || (isOwner() ? "Owner" : activeEmployeeName() || "Kasir");
  const role = currentRole();

  const result = await postSupabaseAction("device-presence", {
    deviceId: ensureDeviceId(),
    employee,
    role,
  });

  if (isCashier() && result?.otherActive) {
    const now = Date.now();
    const lastWarning = Number(localStorage.getItem(storageKeys.lastDeviceWarning) || 0);
    if (now - lastWarning >= 5 * 60 * 1000) {
      localStorage.setItem(storageKeys.lastDeviceWarning, String(now));
      const otherEmployee = result.activeDevice?.employee || "petugas lain";
      window.alert(`Kasir juga sedang aktif di device lain oleh ${otherEmployee}. Pastikan hanya satu kasir yang mengambil transaksi utama.`);
    }
  }
}

async function refreshActiveCashierPresence() {
  if (!navigator.onLine || !isLoggedIn() || !isOwner()) {
    state.activeCashier = { online: false, employee: "" };
    updateEmployeeHeaderState();
    return;
  }
  try {
    const result = await checkOtherActiveDevice("Owner");
    state.activeCashier = {
      online: Boolean(result?.otherActive && result.activeDevice?.employee),
      employee: result?.activeDevice?.employee || "",
    };
  } catch (error) {
    state.activeCashier = { online: false, employee: "" };
  }
  renderEmployeeControls();
  updateEmployeeHeaderState();
}

async function checkRemoteLogout() {
  const auth = getAuth();
  if (!navigator.onLine || !auth?.loggedIn) return;
  const result = await postSupabaseAction("logout-state");
  const marker = result?.marker;
  if (!marker?.at) return;
  const markerTime = new Date(marker.at).getTime();
  const authTime = new Date(auth.at || 0).getTime();
  const lastSeen = Number(localStorage.getItem(storageKeys.lastRemoteLogout) || 0);
  const isTargetDevice = marker.targetDeviceId && marker.targetDeviceId === ensureDeviceId();
  const sameSession = (!marker.role || marker.role === auth.role) && (!marker.employee || marker.employee === auth.employee);
  if ((!sameSession && !isTargetDevice) || !markerTime || markerTime <= authTime || markerTime <= lastSeen) return;
  localStorage.setItem(storageKeys.lastRemoteLogout, String(markerTime));
  recordLogoutSession(auth).catch(() => null);
  logout({ remote: true });
  toast(isTargetDevice ? "Sesi Anda telah dikeluarkan (force logout) oleh Owner." : "Sesi logout dari device lain.");
}


async function clearDevicePresence() {
  if (!navigator.onLine) return;
  await postSupabaseAction("device-presence", {
    deviceId: ensureDeviceId(),
    employee: activeEmployeeName(),
    role: currentRole(),
    logout: true,
  });
}

function updateConnectionStatus() {
  renderPendingSync();
  if (navigator.onLine) {
    refreshOnlineData({ render: true }).catch(() => null);
    syncCloudData({ refresh: false });
    updateDevicePresence().catch(() => null);
    refreshActiveCashierPresence().catch(() => null);
    checkRemoteLogout().catch(() => null);
  }
}

function loadDraftToCart(id) {
  const draft = getOrderDrafts().find((entry) => entry.id === id);
  if (!draft) return null;
  state.cart = draft.items.map((item) => ({ ...item }));
  state.activeDraftId = draft.id;
  state.payingDraftMode = false;
  els.customerName.value = draft.customer === "Walk-in" || draft.customer === "Teman Migi" ? "" : draft.customer;
  els.tableNumber.value = draft.table === "-" ? "" : draft.table;
  els.orderCustomerName.value = draft.customer === "Walk-in" ? "Teman Migi" : draft.customer;
  els.orderTableNumber.value = draft.table === "-" ? "" : draft.table;
  if (els.orderShift) els.orderShift.value = draft.shift || currentShiftName(draft.createdAt);
  setOnlineOrderFieldValues(draft);
  setOrderChannel(draft.channel || "Kasir");
  resetOrderAdjustments();
  // Restore diskon yang sudah di-apply saat order di-save sebagai "Bayar Nanti"
  if (draft.discountVoucherId) {
    const voucher = voucherById(draft.discountVoucherId);
    if (voucher) {
      state.discountVoucherId = voucher.id;
      state.discountType = voucher.type;
      state.discountValue = Number(voucher.value || 0);
      state.discountNote = draft.discountNote || `Voucher ${voucher.code}`;
      if (els.discountVoucherSelect) els.discountVoucherSelect.value = voucher.id;
    }
  } else if (draft.discountType && draft.discountType !== "none" && Number(draft.discountTotal || 0) > 0) {
    // Fallback: restore manual discount jika tidak pakai voucher
    state.discountType = draft.discountType;
    state.discountValue = Number(draft.discountValue || 0);
    state.discountNote = draft.discountNote || "";
  }
  renderDiscountVoucherControls();
  state.serviceType = draft.serviceType || "dine_in";
  syncDineTakeUi();
  renderCart();
  renderMenuGrid();
  return draft;
}

function payDraftOrder(id) {
  const draft = loadDraftToCart(id);
  if (!draft) return;
  state.payingDraftMode = true;
  els.paidAmount.value = totals().grandTotal;
  openOrderModal();
}

function editDraftOrder(id) {
  const draft = loadDraftToCart(id);
  if (!draft) return;
  setActiveView("pos");
  toast("Order belum dibayar dimuat. Tambahkan menu lalu tekan Bayar Nanti.");
}

function selectedMonth() {
  return els.analyticsMonth.value || monthKey();
}

function selectedDailyDate() {
  return els.analyticsDate?.value || dateKey();
}

function dailyReportText(todayTransactions, reportDateValue = selectedDailyDate()) {
  const reportDate = new Date(`${reportDateValue}T12:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  const normalTransactions = revenueTransactions(todayTransactions);
  const staffDrinks = todayTransactions.filter(isStaffDrinkTransaction);
  const revenue = normalTransactions.reduce((sum, entry) => sum + entry.grandTotal, 0);
  const paymentTotals = paymentTotalsFor(normalTransactions);
  const items = normalTransactions.reduce((sum, entry) => sum + entry.items.reduce((inner, item) => inner + item.qty, 0), 0);
  const discountTotal = normalTransactions.reduce((sum, entry) => sum + Number(entry.discountTotal || 0), 0);
  const staffValue = staffDrinks.reduce((sum, entry) => sum + Number(entry.originalTotal || entry.subtotal || 0), 0);
  const dailyCash = getDailyCashReport(reportDateValue);
  const orderedItems = [...normalTransactions.reduce((map, entry) => {
    entry.items.forEach((item) => {
      const current = map.get(item.id) || { name: item.name, category: item.category || "Lainnya", qty: 0, revenue: 0 };
      current.qty += item.qty;
      current.revenue += item.price * item.qty;
      map.set(item.id, current);
    });
    return map;
  }, new Map()).values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);
  const orderedCategoryLines = groupedReceiptItems(orderedItems)
    .flatMap(([category, items]) => [
      `${category}:`,
      ...items.map((item) => `- ${item.name}: ${item.qty} pcs (${money(item.revenue)})`),
    ]);
  const shiftLines = ["Shift 1", "Shift 2"].map((shift) => {
    const transactions = normalTransactions.filter((entry) => transactionShift(entry) === shift);
    const shiftRevenue = transactions.reduce((sum, entry) => sum + entry.grandTotal, 0);
    return `- ${shift}: ${money(shiftRevenue)} (${transactions.length} transaksi)`;
  });
  const dailyContribution = computeSalesContribution(normalTransactions);
  const contributionLines = dailyContribution.segments.map(
    (seg) => `- ${seg.label}: ${money(seg.revenue)} (${formatContributionPercent(seg.share)} · ${seg.qty} item)`,
  );

  return [
    "Laporan Penjualan",
    reportDate,
    "",
    `Total Penjualan: ${money(revenue)}`,
    `Transaksi Normal: ${normalTransactions.length}`,
    `Item terjual: ${items}`,
    `Total Diskon: ${money(discountTotal)}`,
    "",
    "Kontribusi Penjualan:",
    ...contributionLines,
    "",
    "Klasifikasi Pembayaran:",
    ...paymentReportMethods().map((method) => `- ${method}: ${money(paymentTotals.get(method) || 0)}`),
    "",
    "Rincian Shift:",
    ...shiftLines,
    "",
    `Kas Harian untuk Kembalian: ${dailyCash ? money(dailyCash.amount) : "-"}`,
    ...(dailyCash?.employee ? [`Dicatat oleh: ${dailyCash.employee}`] : []),
    "",
    "Konsumsi Crew:",
    ...(staffDrinks.length ? staffDrinks.map((entry) => `- ${transactionEmployeeDisplay(entry)}: ${staffDrinkItemsLabel(entry)} (${money(entry.originalTotal || entry.subtotal || 0)})`) : ["- Belum ada Staff Drink"]),
    `Nilai konsumsi: ${money(staffValue)}`,
    "",
    "Rincian Orderan per Kategori:",
    ...(orderedCategoryLines.length ? orderedCategoryLines : ["- Belum ada order"]),
    ...closingChecklistReportLines(reportDateValue),
  ].join("\n");
}

function renderDailySummaryLoadError(reportDateValue, message = "") {
  const safeMessage = message || "Data Supabase belum bisa dimuat.";
  if (els.dailySummary) {
    els.dailySummary.innerHTML = `
      <div class="empty-state analytics-error-state">
        Gagal memuat data Supabase untuk ${escapeHtml(reportDateValue)}. ${escapeHtml(safeMessage)}
      </div>
    `;
  }
  if (els.dailyReportText) {
    els.dailyReportText.textContent = `Gagal memuat laporan harian ${reportDateValue}.\n${safeMessage}\n\nCoba sync ulang atau cek koneksi sebelum memakai angka laporan.`;
  }
}

function renderDailySummary(todayTransactions, reportDateValue = selectedDailyDate()) {
  if (!els.dailySummary) return;
  const normalTransactions = revenueTransactions(todayTransactions);
  const staffDrinks = todayTransactions.filter(isStaffDrinkTransaction);
  const revenue = normalTransactions.reduce((sum, entry) => sum + entry.grandTotal, 0);
  const items = normalTransactions.reduce((sum, entry) => sum + entry.items.reduce((inner, item) => inner + item.qty, 0), 0);
  const discountTotal = normalTransactions.reduce((sum, entry) => sum + Number(entry.discountTotal || 0), 0);
  const staffValue = staffDrinks.reduce((sum, entry) => sum + Number(entry.originalTotal || entry.subtotal || 0), 0);
  const paymentTotals = paymentTotalsFor(normalTransactions);
  const dailyCash = getDailyCashReport(reportDateValue);
  const shiftTotals = ["Shift 1", "Shift 2"].map((shift) => {
    const transactions = normalTransactions.filter((entry) => transactionShift(entry) === shift);
    return {
      shift,
      revenue: transactions.reduce((sum, entry) => sum + entry.grandTotal, 0),
      count: transactions.length,
      items: transactions.reduce((sum, entry) => sum + entry.items.reduce((inner, item) => inner + item.qty, 0), 0),
    };
  });
  const dailyContribution = computeSalesContribution(normalTransactions);
  const topItem = [...normalTransactions.reduce((map, entry) => {
    entry.items.forEach((item) => {
      const current = map.get(item.id) || { name: item.name, qty: 0 };
      current.qty += item.qty;
      map.set(item.id, current);
    });
    return map;
  }, new Map()).values()].sort((a, b) => b.qty - a.qty)[0];

  els.dailySummary.innerHTML = `
    <article><span>Total penjualan</span><strong>${money(revenue)}</strong></article>
    <article><span>Transaksi normal</span><strong>${normalTransactions.length}</strong></article>
    <article><span>Item terjual</span><strong>${items}</strong></article>
    <article><span>Menu paling jalan</span><strong>${topItem ? `${topItem.name} (${topItem.qty})` : "-"}</strong></article>
    <article><span>Total diskon</span><strong>${money(discountTotal)}</strong></article>
    <article><span>Konsumsi crew</span><strong>${staffDrinks.length} staff drink</strong><small>${money(staffValue)}</small></article>
    <article class="daily-cash-summary">
      <span>Kas harian untuk kembalian</span>
      <strong>${dailyCash ? money(dailyCash.amount) : "-"}</strong>
      ${dailyCash?.employee ? `<small>Dicatat ${escapeHtml(dailyCash.employee)}</small>` : ""}
    </article>
    <div class="daily-segment-summary">
      <div class="daily-segment-summary-head">Kontribusi Penjualan Hari Ini</div>
      ${dailyContribution.segments
        .map(
          (seg) => `
            <div class="daily-segment-row">
              <span class="daily-segment-row-label"><i class="contribution-dot" style="background:${seg.color}" aria-hidden="true"></i>${escapeHtml(seg.label)}</span>
              <span class="daily-segment-row-values">
                <small>${formatContributionPercent(seg.share)} · ${seg.qty} item</small>
                <strong>${money(seg.revenue)}</strong>
              </span>
            </div>
          `,
        )
        .join("")}
    </div>
    <div class="shift-summary">
      ${shiftTotals
        .map(
          (item) => `
            <div>
              <span>${item.shift}</span>
              <strong>${money(item.revenue)}</strong>
              <small>${item.count} transaksi · ${item.items} item</small>
            </div>
          `,
        )
        .join("")}
    </div>
    <div class="payment-summary">
      ${paymentReportMethods()
        .map((method) => {
          const meta = paymentUiMeta(method);
          return `
            <div class="payment-summary-row payment-summary-row-${meta.tone}">
              <span><i class="ph ${meta.icon}" aria-hidden="true"></i>${method}</span>
              <strong>${money(paymentTotals.get(method) || 0)}</strong>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
  if (els.dailyReportText) els.dailyReportText.textContent = dailyReportText(todayTransactions, reportDateValue);
}

async function copyDailyReport() {
  const text = els.dailyReportText?.textContent?.trim();
  if (!text) return toast("Belum ada laporan untuk dicopy.");
  try {
    await navigator.clipboard.writeText(text);
    toast("Laporan dicopy.");
  } catch {
    toast("Browser memblokir clipboard. Seleksi teks laporan secara manual.");
  }
}

function shareDailyReportToWhatsApp() {
  const existingText = els.dailyReportText?.textContent?.trim() || state.reportShareText;
  if (!existingText) return toast("Belum ada laporan untuk dibagikan.");
  const reportDateValue = selectedDailyDate() || dateKey();
  const isToday = reportDateValue === dateKey();
  const shift = currentShiftName();

  const sendReport = () => {
    const refreshedText = isToday
      ? (existingText.startsWith("Laporan Shift")
          ? shiftReportText(shift, reportDateValue)
          : dailyReportText(dayTransactions(reportDateValue), reportDateValue))
      : existingText;
    state.reportShareText = refreshedText;
    if (els.dailyReportText) els.dailyReportText.textContent = refreshedText;
    openWhatsAppReport(refreshedText);
    if (els.dailyReportShareStatus) els.dailyReportShareStatus.textContent = "Laporan dibuka di WhatsApp";
  };

  if (!isToday) {
    sendReport();
    return;
  }

  requireClosingChecklist({
    shift,
    reportDateValue,
    actionLabel: "Konfirmasi & Kirim ke WA",
    onComplete: sendReport,
  });
}

function pdfEscape(value = "") {
  return String(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapPdfLine(text, maxChars = 92) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function dailyReportPdfLines(transactions = [], reportDateValue = selectedDailyDate()) {
  const normalTransactions = revenueTransactions(transactions);
  const reportDate = new Date(`${reportDateValue}T12:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  const revenue = normalTransactions.reduce((sum, entry) => sum + Number(entry.grandTotal || 0), 0);
  const discountTotal = normalTransactions.reduce((sum, entry) => sum + Number(entry.discountTotal || 0), 0);
  const subtotal = normalTransactions.reduce((sum, entry) => sum + Number(entry.subtotal || entry.originalTotal || entry.grandTotal || 0), 0);
  const paymentTotals = paymentTotalsFor(normalTransactions);
  const productRows = [...normalTransactions.reduce((map, entry) => {
    (entry.items || []).forEach((item) => {
      const key = item.id || item.name;
      const current = map.get(key) || { name: item.name, qty: 0, revenue: 0 };
      current.qty += Number(item.qty || 0);
      current.revenue += Number(item.qty || 0) * Number(item.price || 0);
      map.set(key, current);
    });
    return map;
  }, new Map()).values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);
  const lines = [
    "Kasir Migi",
    `Laporan Penjualan Harian - ${reportDate}`,
    "",
    `Total transaksi: ${normalTransactions.length}`,
    `Total pendapatan: ${money(subtotal)}`,
    `Total diskon: ${money(discountTotal)}`,
    `Total penjualan bersih: ${money(revenue)}`,
    "",
    "Rincian metode pembayaran:",
    ...paymentReportMethods().map((method) => `- ${method}: ${money(paymentTotals.get(method) || 0)}`),
    "",
    "Rincian produk terjual:",
    ...(productRows.length ? productRows.map((item) => `- ${item.name}: ${quantityLabel(item.qty)} pcs (${money(item.revenue)})`) : ["- Belum ada produk terjual"]),
    "",
    "Daftar transaksi:",
  ];

  if (!normalTransactions.length) lines.push("- Belum ada transaksi valid pada tanggal ini.");
  normalTransactions
    .slice()
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .forEach((entry) => {
      const time = new Date(entry.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      lines.push("");
      lines.push(`${entry.id} | ${time} | ${transactionEmployeeDisplay(entry)} | ${transactionShift(entry)} | ${transactionPaymentMethod(entry)}`);
      lines.push(`Pelanggan: ${entry.customer || "Teman Migi"}`);
      (entry.items || []).forEach((item) => {
        const qty = Number(item.qty || 0);
        const price = Number(item.price || 0);
        lines.push(`- ${item.name} | ${quantityLabel(qty)} x ${money(price)} = ${money(qty * price)}`);
      });
      lines.push(`Subtotal: ${money(entry.subtotal || entry.originalTotal || entry.grandTotal || 0)} | Diskon: ${money(entry.discountTotal || 0)} | Total akhir: ${money(entry.grandTotal || 0)}`);
      lines.push(`Nominal pembayaran: ${money(entry.paid || 0)} | Kembalian: ${money(entry.change || 0)}`);
      const note = entry.note || entry.discountNote || entry.editReason || "";
      if (note) lines.push(`Catatan: ${note}`);
    });
  return lines;
}

function buildSimplePdf(lines = []) {
  const encoder = new TextEncoder();
  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 42;
  const fontSize = 10;
  const lineHeight = 15;
  const linesPerPage = Math.floor((pageHeight - margin * 2) / lineHeight);
  const pages = [];
  for (let index = 0; index < lines.length; index += linesPerPage) pages.push(lines.slice(index, index + linesPerPage));
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>"];
  const pageRefs = [];
  const contentObjects = [];
  pages.forEach((pageLines, pageIndex) => {
    const content = [
      "BT",
      `/F1 ${fontSize} Tf`,
      `${margin} ${pageHeight - margin} Td`,
      `${lineHeight} TL`,
      ...pageLines.flatMap((line) => wrapPdfLine(line).map((wrapped) => `(${pdfEscape(wrapped)}) Tj T*`)),
      "ET",
    ].join("\n");
    const pageObjectNumber = 3 + pageIndex * 2;
    const contentObjectNumber = pageObjectNumber + 1;
    pageRefs.push(`${pageObjectNumber} 0 R`);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${3 + pages.length * 2} 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`);
    const contentBytes = encoder.encode(content);
    contentObjects.push(`<< /Length ${contentBytes.length} >>\nstream\n${content}\nendstream`);
  });
  objects.push(`<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pages.length} >>`);
  const orderedObjects = [objects[0], objects[objects.length - 1]];
  for (let index = 1; index < objects.length - 1; index += 1) {
    orderedObjects.push(objects[index]);
    orderedObjects.push(contentObjects[index - 1]);
  }
  orderedObjects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  orderedObjects.forEach((object, index) => {
    offsets.push(encoder.encode(pdf).length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${orderedObjects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${orderedObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([encoder.encode(pdf)], { type: "application/pdf" });
}

async function downloadDailyReportPdf() {
  try {
    const reportDateValue = selectedDailyDate();
    const loaded = await refreshAnalyticsPeriod({ month: reportDateValue.slice(0, 7), range: "daily", silent: false });
    if (!loaded && navigator.onLine) throw new Error(state.analyticsLoadError || "Arsip Supabase belum bisa dimuat.");
    const transactions = analyticsSourceForDate(reportDateValue).filter((entry) => transactionReportDate(entry) === reportDateValue);
    const lines = dailyReportPdfLines(transactions, reportDateValue);
    const blob = buildSimplePdf(lines);
    const label = new Date(`${reportDateValue}T12:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }).replace(/\s+/g, "-");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Kasir-Migi-Laporan-${label}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast("PDF laporan dibuat.");
  } catch (error) {
    toast(error.message || "PDF laporan belum bisa dibuat.");
  }
}

function analyticsSourceForPeriod(key = analyticsPeriodKey()) {
  return state.analyticsPeriodKey === key && Array.isArray(state.analyticsPeriodTransactions)
    ? state.analyticsPeriodTransactions
    : getHistory();
}

function analyticsSourceForMonth(month = selectedMonth()) {
  const yearKey = `year:${month.slice(0, 4)}`;
  const monthKeyValue = `month:${month}`;
  if (state.analyticsPeriodKey === yearKey && Array.isArray(state.analyticsPeriodTransactions)) return state.analyticsPeriodTransactions;
  if (state.analyticsPeriodKey === monthKeyValue && Array.isArray(state.analyticsPeriodTransactions)) return state.analyticsPeriodTransactions;
  return getHistory();
}

function analyticsSourceForDate(date = dateKey()) {
  return analyticsSourceForMonth(date.slice(0, 7));
}

function analyticsArchiveCoversPeriodKey(periodKey = "") {
  if (!periodKey) return false;
  if (state.analyticsPeriodKey === periodKey) return true;
  if (periodKey.startsWith("month:")) {
    const yearKey = `year:${periodKey.slice(6, 10)}`;
    return state.analyticsPeriodKey === yearKey;
  }
  return false;
}

function analyticsLoadFailedForPeriod(periodKey = "") {
  return Boolean(
    navigator.onLine
    && state.analyticsLoadError
    && state.analyticsLoadErrorPeriodKey === periodKey
    && !analyticsArchiveCoversPeriodKey(periodKey),
  );
}

function filteredMonthHistory() {
  const month = selectedMonth();
  return analyticsSourceForMonth(month).filter((entry) => transactionReportMonth(entry) === month);
}

function filteredAnalyticsHistory() {
  if (state.chartRange === "daily") return filteredMonthHistory();
  const year = String(selectedAnalyticsYear());
  return analyticsSourceForPeriod(`year:${year}`).filter((entry) => transactionReportYear(entry) === year);
}

function renderAnalyticsControls() {
  const yearlyMode = state.chartRange !== "daily";
  if (els.analyticsMonth) els.analyticsMonth.hidden = yearlyMode;
  if (els.analyticsDate) els.analyticsDate.hidden = yearlyMode;
  if (els.analyticsYear) els.analyticsYear.hidden = !yearlyMode;
}

function isPastMonth(month) {
  if (!month || month.length < 7) return false;
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return month < currentMonth;
}

async function refreshAnalyticsPeriod({ render = true, month = selectedMonth(), range = state.chartRange, silent = false } = {}) {
  if (!navigator.onLine) {
    state.analyticsPeriodKey = "";
    state.analyticsPeriodTransactions = [];
    return false;
  }
  if (isLoggedIn() && isOwner() && localStorage.getItem(storageKeys.juneRecoverySynced) !== "true") {
    await loadCloudData().catch(() => null);
  }
  await ensureJuneRecoveryImported().catch(() => null);

  // ── Instant render dari localStorage per-bulan (past months only) ──
  if (range === "daily" && isPastMonth(month)) {
    const localKey = storageKeys.analyticsMonthCache + month;
    try {
      const cached = JSON.parse(localStorage.getItem(localKey));
      if (Array.isArray(cached) && cached.length > 0) {
        const periodKey = `month:${month}`;
        state.analyticsPeriodKey = periodKey;
        state.analyticsPeriodTransactions = cached;
        state.analyticsPeriodLoading = false;
        state.analyticsLoadError = "";
        state.analyticsLoadErrorPeriodKey = "";
        if (render) {
          renderAnalytics();
          renderHistory();
        }
        return true;
      }
    } catch {
      // Lanjut ke server fetch
    }
  }

  const requestId = state.analyticsPeriodRequestId + 1;
  state.analyticsPeriodRequestId = requestId;
  state.analyticsPeriodLoading = true;
  const periodKey = range === "daily" ? `month:${month}` : `year:${selectedAnalyticsYear()}`;
  if (render) {
    renderAnalytics();
    renderHistory();
  }
  try {
    const { startDate, endDate } = range === "daily" ? monthDateRange(month) : yearDateRange(selectedAnalyticsYear());

    // ── Coba cached summary dari server untuk bulan lalu ──
    let transactions = null;
    let deletedTransactions = null;

    if (range === "daily" && isPastMonth(month)) {
      try {
        const cached = await postSupabaseAction("get-analytics-summary", { month });
        if (cached?.success && cached?.found && Array.isArray(cached.summary?.transactions)) {
          transactions = cached.summary.transactions;
          deletedTransactions = cached.summary.deletedTransactions || [];
        }
      } catch {
        // Fallback ke live fetch
      }
    }

    // ── Live fetch jika tidak ada cache ──
    if (!transactions) {
      const result = await postSupabaseAction("get-transactions", {
        startDate,
        endDate,
        limit: 5000,
      });
      if (!result?.success || !Array.isArray(result.transactions)) throw new Error(result?.error || "Ambil arsip analitik gagal.");
      transactions = result.transactions;
      deletedTransactions = result.deletedTransactions || [];

      // ── Auto-cache past months di server (fire-and-forget) ──
      if (range === "daily" && isPastMonth(month) && isOwner()) {
        postSupabaseAction("compute-analytics-summary", { month }).catch(() => null);
      }
    }

    if (requestId !== state.analyticsPeriodRequestId) return false;
    await cacheCloudTransactionsWithPending(transactions);
    state.analyticsPeriodKey = periodKey;
    state.analyticsPeriodTransactions = transactions;
    writeJson(storageKeys.analyticsCache, { key: periodKey, transactions });
    state.analyticsLoadError = "";
    state.analyticsLoadErrorPeriodKey = "";
    if (Array.isArray(deletedTransactions)) mergeDeletedTransactionTombstones(deletedTransactions);
    if (requestId === state.analyticsPeriodRequestId) state.analyticsPeriodLoading = false;

    // ── Simpan cache per-bulan di localStorage untuk bulan lalu ──
    if (range === "daily" && isPastMonth(month)) {
      try {
        localStorage.setItem(storageKeys.analyticsMonthCache + month, JSON.stringify(transactions));
      } catch {
        // localStorage penuh — abaikan
      }
    }

    if (render) {
      renderAnalytics();
      renderHistory();
    }
    return true;
  } catch (error) {
    if (requestId === state.analyticsPeriodRequestId) {
      state.analyticsPeriodLoading = false;
      state.analyticsLoadError = error.message || "Arsip analitik belum bisa dimuat.";
      state.analyticsLoadErrorPeriodKey = periodKey;
      if (render) {
        renderAnalytics();
        renderHistory();
      }
    }
    if (!silent) toast(error.message || "Arsip analitik belum bisa dimuat.");
    return false;
  } finally {
    if (requestId === state.analyticsPeriodRequestId) state.analyticsPeriodLoading = false;
  }
}

function discountTypeLabel(type = "") {
  if (type === "percent") return "Persen";
  if (type === "nominal") return "Nominal";
  return "Diskon";
}

function renderDiscountAnalytics(discountedTransactions = []) {
  if (!els.discountAnalyticsList) return;
  if (!discountedTransactions.length) {
    els.discountAnalyticsList.innerHTML = `<div class="empty-state">Belum ada diskon di bulan ini.</div>`;
    return;
  }
  const byType = [...discountedTransactions.reduce((map, entry) => {
    const label = discountTypeLabel(entry.discountType);
    const current = map.get(label) || { label, count: 0, total: 0 };
    current.count += 1;
    current.total += Number(entry.discountTotal || 0);
    map.set(label, current);
    return map;
  }, new Map()).values()];
  const byCode = [...discountedTransactions.reduce((map, entry) => {
    const label = entry.discountCode || entry.discountNote || "Voucher";
    const current = map.get(label) || { label, count: 0, total: 0 };
    current.count += 1;
    current.total += Number(entry.discountTotal || 0);
    map.set(label, current);
    return map;
  }, new Map()).values()]
    .sort((a, b) => b.total - a.total)
    .slice(0, 4);
  const noteRows = [...discountedTransactions.reduce((map, entry) => {
    const note = String(entry.discountNote || "Tanpa catatan").trim() || "Tanpa catatan";
    const current = map.get(note) || { label: note, count: 0, total: 0 };
    current.count += 1;
    current.total += Number(entry.discountTotal || 0);
    map.set(note, current);
    return map;
  }, new Map()).values()]
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);
  const rows = [
    ...byCode.map((item) => ({ ...item, meta: `${item.count} transaksi · voucher` })),
    ...byType.map((item) => ({ ...item, meta: `${item.count} transaksi` })),
    ...noteRows.map((item) => ({ ...item, meta: `${item.count} transaksi · catatan` })),
  ];
  els.discountAnalyticsList.innerHTML = rows
    .map((item) => `
      <article class="discount-analytics-row">
        <div>
          <b>${escapeHtml(item.label)}</b>
          <span>${escapeHtml(item.meta)}</span>
        </div>
        <strong>${money(item.total)}</strong>
      </article>
    `)
    .join("");
}

function renderDiscountVoucherList() {
  if (!els.discountVoucherList) return;
  const vouchers = getDiscountVouchers();
  if (!vouchers.length) {
    els.discountVoucherList.innerHTML = `<div class="empty-state">Belum ada voucher. Buat voucher pertama dari form di atas.</div>`;
    return;
  }
  els.discountVoucherList.innerHTML = vouchers
    .map((voucher) => `
      <article class="discount-analytics-row voucher-row ${voucher.active === false ? "inactive" : ""}">
        <div>
          <b>${escapeHtml(voucherLabel(voucher))}</b>
          <span>${escapeHtml(voucher.note || "Tanpa catatan")} · ${voucher.active === false ? "Nonaktif" : "Aktif"}</span>
        </div>
        <div class="voucher-row-actions">
          <button class="secondary-button compact" data-toggle-voucher="${escapeHtml(voucher.id)}" type="button">${voucher.active === false ? "Aktifkan" : "Nonaktifkan"}</button>
          <button class="secondary-button compact danger-text" data-delete-voucher="${escapeHtml(voucher.id)}" type="button">Hapus</button>
        </div>
      </article>
    `)
    .join("");
}

async function saveDiscountVoucher(event) {
  event.preventDefault();
  if (!isOwner()) {
    toast("Voucher hanya bisa dibuat Owner.");
    return;
  }
  const code = normalizeVoucherCode(els.voucherCode?.value || "");
  const type = els.voucherType?.value === "nominal" ? "nominal" : "percent";
  const value = parseVoucherValue(els.voucherValue?.value || "", type);
  const note = els.voucherNote?.value.trim() || "";
  if (!code) return toast("Kode voucher perlu diisi.");
  if (!value) return toast("Nilai voucher perlu diisi.");
  if (type === "percent" && value > 100) return toast("Diskon persen maksimal 100%.");

  const vouchers = getDiscountVouchers();
  const id = idFromName(code);
  const existingIndex = vouchers.findIndex((voucher) => voucher.id === id || voucher.code === code);
  const row = {
    id,
    code,
    type,
    value,
    note,
    active: true,
    createdAt: existingIndex >= 0 ? vouchers[existingIndex].createdAt || new Date().toISOString() : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  if (existingIndex >= 0) vouchers[existingIndex] = { ...vouchers[existingIndex], ...row };
  else vouchers.unshift(row);
  saveDiscountVouchers(vouchers);
  try {
    await syncSettingsToCloud({ force: true });
    await pullSettingsFromSupabase({ render: false });
    toast("Voucher tersimpan dan tersinkron.");
  } catch {
    toast("Voucher tersimpan lokal, tapi sync cloud belum berhasil.");
  }
  els.discountVoucherForm?.reset();
  clearDiscountState();
  renderAll();
}

async function mutateDiscountVoucher(id, updater) {
  if (!isOwner()) return toast("Voucher hanya bisa diubah Owner.");
  const vouchers = getDiscountVouchers();
  const index = vouchers.findIndex((voucher) => voucher.id === id);
  if (index < 0) return;
  const next = updater(vouchers[index], vouchers);
  const result = Array.isArray(next)
    ? next
    : vouchers.map((voucher, entryIndex) => (entryIndex === index ? next : voucher));
  saveDiscountVouchers(result);
  if (state.discountVoucherId === id && (!next || next.active === false || Array.isArray(next))) clearDiscountState();
  renderAll();
  try {
    await syncSettingsToCloud({ force: true });
  } catch {
    toast("Voucher berubah lokal, tapi sync cloud belum berhasil.");
  }
}

const ANALYTICS_SALES_SEGMENTS = [
  { key: "minuman", label: "Minuman", tone: "drinks", color: "#00349b" },
  { key: "pastries", label: "Pastries", tone: "pastries", color: "#d97706" },
  { key: "kopi_bubuk", label: "Kopi Bubuk & Roastbean", tone: "beans", color: "#0f766e" },
];

function analyticsSegmentForItem(item = {}) {
  const category = String(item?.category || "").trim().toLowerCase();
  const name = String(item?.name || "").trim().toLowerCase();

  // 1. Custom Order di kasir (selalu Bean Kopi / Houseblend) atau kategori bean/bubuk/roastbean/kemasan/grade/satsetan
  if (
    item?.isCustomOrder ||
    /\b(beans?|roast\s*beans?|roastbeans?|bubuk|powder|kemasan|biji\s*kopi|ground\s*coffee|grade|satsetan|sasetan|saset|sachet)\b/i.test(category)
  ) {
    return "kopi_bubuk";
  }

  // 2. Kategori Pastries / Snack / Makanan
  if (
    /\b(pastry|pastries|snack|makanan|food|roti|cake|kue|bakery|dessert|cemilan|camilan)\b/i.test(category)
  ) {
    return "pastries";
  }

  // 3. Deteksi nama untuk kemasan roastbean / kopi bubuk / satsetan / grade (termasuk data lama / recovery)
  if (
    /\b(roast\s*beans?|roastbeans?|kopi\s*bubuk|bubuk|kemasan|house\s*blend|houseblend|biji\s*kopi|beans?|satsetan|sasetan|saset|sachet|grade)\b/i.test(name) ||
    /\b\d+\s*(gr|gram|kg|ons)\b/i.test(name)
  ) {
    return "kopi_bubuk";
  }

  // 4. Deteksi nama untuk Pastries / Snack (jika kategori kosong/Recovery)
  if (
    /\b(muffin|cookies?|cake|pudding|puding|roti|donuts?|donat|croissant|toast|pastry|brownies?|pie|tart|waffle|pancake|sandwich|burger|kentang|fries|snack|dimsum|pisang|risol|cireng|kue|bolu|danish|scone|churros|panini|bagel)\b/i.test(name)
  ) {
    return "pastries";
  }

  // 5. Default: Minuman (Es Kopi, Americano, Manual Brew, Botolan, Milk Based, Non Kopi, Air Minum, dll.)
  return "minuman";
}

function formatContributionPercent(value = 0) {
  const num = Number(value) || 0;
  if (num <= 0) return "0%";
  if (num >= 99.95) return "100%";
  return `${num.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function computeSalesContribution(transactions = []) {
  const map = new Map(
    ANALYTICS_SALES_SEGMENTS.map((seg) => [
      seg.key,
      { ...seg, revenueFloat: 0, revenue: 0, qty: 0, txCount: 0, customOrderCount: 0, share: 0 },
    ]),
  );

  (Array.isArray(transactions) ? transactions : []).forEach((entry) => {
    const items = Array.isArray(entry?.items) ? entry.items : [];
    if (!items.length) return;
    const itemsGross = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
    const entryNet = Number(entry?.grandTotal ?? itemsGross);
    const ratio = itemsGross > 0 ? entryNet / itemsGross : 0;
    const seenSegments = new Set();

    items.forEach((item) => {
      const segKey = analyticsSegmentForItem(item);
      const bucket = map.get(segKey);
      if (!bucket) return;
      const qty = Number(item.qty || 0);
      const gross = Number(item.price || 0) * qty;
      bucket.revenueFloat += gross * ratio;
      bucket.qty += qty;
      if (item.isCustomOrder) bucket.customOrderCount += qty;
      seenSegments.add(segKey);
    });

    seenSegments.forEach((segKey) => {
      const bucket = map.get(segKey);
      if (bucket) bucket.txCount += 1;
    });
  });

  const segments = ANALYTICS_SALES_SEGMENTS.map((seg) => {
    const bucket = map.get(seg.key);
    bucket.revenue = Math.round(bucket.revenueFloat);
    return bucket;
  });

  const totalRevenue = segments.reduce((sum, seg) => sum + seg.revenue, 0);
  segments.forEach((seg) => {
    seg.share = totalRevenue > 0 ? (seg.revenue / totalRevenue) * 100 : 0;
  });

  return { segments, totalRevenue };
}

function renderSalesContribution(history = [], periodLabel = "bulan ini") {
  if (els.contributionPeriodLabel) {
    els.contributionPeriodLabel.textContent = periodLabel.charAt(0).toUpperCase() + periodLabel.slice(1);
  }
  if (!els.contributionGrid) return;

  const { segments, totalRevenue } = computeSalesContribution(history);

  if (els.contributionBar) {
    els.contributionBar.innerHTML = totalRevenue > 0
      ? segments
          .filter((seg) => seg.revenue > 0)
          .map(
            (seg) =>
              `<div class="contribution-bar-seg contribution-bar-seg-${seg.tone}" style="width:${seg.share.toFixed(2)}%" title="${escapeHtml(seg.label)}: ${money(seg.revenue)} (${formatContributionPercent(seg.share)})"></div>`,
          )
          .join("")
      : "";
  }

  els.contributionGrid.innerHTML = segments
    .map(
      (seg) => `
        <article class="contribution-card contribution-card-${seg.tone}">
          <div class="contribution-card-head">
            <span class="contribution-card-title">
              <i class="contribution-dot" aria-hidden="true"></i>
              ${escapeHtml(seg.label)}
            </span>
            <span class="contribution-pct">${formatContributionPercent(seg.share)}</span>
          </div>
          <strong>${money(seg.revenue)}</strong>
          <small>${seg.txCount} transaksi · ${seg.qty} item${seg.key === "kopi_bubuk" && seg.customOrderCount > 0 ? ` (${seg.customOrderCount} custom)` : ""}</small>
        </article>
      `,
    )
    .join("");
}

function renderAnalytics() {
  renderAnalyticsControls();

  /* ── Skeleton loading state ── */
  const analyticsPanel = document.querySelector("#view-analytics");
  const metricGrid = analyticsPanel?.querySelector(".metric-grid");
  if (els.analyticsLoadingBanner) {
    els.analyticsLoadingBanner.hidden = !state.analyticsPeriodLoading;
    els.analyticsLoadingBanner.style.display = state.analyticsPeriodLoading ? "flex" : "none";
  }
  if (metricGrid) metricGrid.classList.toggle("analytics-loading", state.analyticsPeriodLoading);

  if (state.analyticsPeriodLoading) {
    // Show placeholder text that gets the shimmer effect via CSS
    const placeholderVal = "———";
    if (els.monthRevenue) els.monthRevenue.textContent = placeholderVal;
    if (els.monthTunaiRevenue) els.monthTunaiRevenue.textContent = placeholderVal;
    if (els.monthQrisRevenue) els.monthQrisRevenue.textContent = placeholderVal;
    if (els.monthDiscountTotal) els.monthDiscountTotal.textContent = placeholderVal;
    if (els.monthDiscountCount) els.monthDiscountCount.textContent = placeholderVal;
    if (els.avgDailyRevenue) els.avgDailyRevenue.textContent = placeholderVal;
    if (els.monthTransactions) els.monthTransactions.textContent = placeholderVal;
    if (els.monthItems) els.monthItems.textContent = placeholderVal;
    // Skeleton rows for bestseller, insight, contribution, and ingredient lists
    const skeletonRows = Array.from({ length: 4 }, () => `<div class="skeleton-row" style="margin-bottom:8px"></div>`).join("");
    if (els.contributionBar) els.contributionBar.innerHTML = "";
    if (els.contributionGrid) els.contributionGrid.innerHTML = Array.from({ length: 3 }, () => `<div class="skeleton-row" style="height:88px"></div>`).join("");
    if (els.bestsellerList) els.bestsellerList.innerHTML = skeletonRows;
    if (els.insightList) els.insightList.innerHTML = skeletonRows;
    if (els.ingredientOutList) els.ingredientOutList.innerHTML = skeletonRows;
    // Skeleton for chart
    const chartCanvas = els.revenueChart;
    if (chartCanvas) {
      chartCanvas.style.display = "none";
      let skeletonChart = chartCanvas.parentElement.querySelector(".skeleton-chart");
      if (!skeletonChart) {
        skeletonChart = document.createElement("div");
        skeletonChart.className = "skeleton-chart";
        chartCanvas.parentElement.appendChild(skeletonChart);
      }
    }
    return;
  }

  // Remove skeleton chart placeholder when loading is done
  const skeletonChart = analyticsPanel?.querySelector(".skeleton-chart");
  if (skeletonChart) skeletonChart.remove();
  if (els.revenueChart) els.revenueChart.style.display = "";

  const requestedPeriodKey = state.chartRange === "daily" ? `month:${selectedMonth()}` : `year:${selectedAnalyticsYear()}`;
  if (analyticsLoadFailedForPeriod(requestedPeriodKey)) {
    const message = `Gagal memuat arsip Supabase: ${state.analyticsLoadError}`;
    if (els.analyticsRevenueLabel) els.analyticsRevenueLabel.textContent = "Omset";
    if (els.analyticsTunaiLabel) els.analyticsTunaiLabel.textContent = "Tunai";
    if (els.analyticsQrisLabel) els.analyticsQrisLabel.textContent = "QRIS";
    if (els.analyticsAverageLabel) els.analyticsAverageLabel.textContent = "Rata-rata";
    if (els.analyticsDiscountLabel) els.analyticsDiscountLabel.textContent = "Diskon";
    if (els.monthRevenue) els.monthRevenue.textContent = "-";
    if (els.monthTunaiRevenue) els.monthTunaiRevenue.textContent = "-";
    if (els.monthQrisRevenue) els.monthQrisRevenue.textContent = "-";
    if (els.monthDiscountTotal) els.monthDiscountTotal.textContent = "-";
    if (els.monthDiscountCount) els.monthDiscountCount.textContent = "-";
    if (els.avgDailyRevenue) els.avgDailyRevenue.textContent = "-";
    if (els.monthTransactions) els.monthTransactions.textContent = "-";
    if (els.monthItems) els.monthItems.textContent = "-";
    if (els.contributionBar) els.contributionBar.innerHTML = "";
    if (els.contributionGrid) els.contributionGrid.innerHTML = `<div class="empty-state analytics-error-state" style="grid-column:1/-1">${escapeHtml(message)}</div>`;
    if (els.bestsellerList) els.bestsellerList.innerHTML = `<div class="empty-state analytics-error-state">${escapeHtml(message)}</div>`;
    if (els.insightList) els.insightList.innerHTML = `<div class="empty-state analytics-error-state">Jangan gunakan angka laporan sampai archive berhasil dimuat.</div>`;
    if (els.ingredientOutList) els.ingredientOutList.innerHTML = `<div class="empty-state analytics-error-state">Data bahan keluar belum dimuat.</div>`;
    renderRevenueChart([]);
    renderDiscountVoucherList();
    renderDiscountAnalytics([]);
    return;
  }
  const periodHistory = filteredAnalyticsHistory();
  const staffDrinks = periodHistory.filter(isStaffDrinkTransaction);
  const history = revenueTransactions(periodHistory);
  const ingredientUsage = ingredientUsageFromHistory(periodHistory);
  const yearlyMode = state.chartRange !== "daily";
  const periodLabel = yearlyMode ? "tahun ini" : "bulan ini";
  const revenue = history.reduce((sum, entry) => sum + entry.grandTotal, 0);
  const monthPaymentTotals = paymentTotalsFor(history);
  const monthTunai = monthPaymentTotals.get("Tunai") || 0;
  const monthQris = monthPaymentTotals.get("QRIS") || 0;
  const discountedTransactions = history.filter((entry) => Number(entry.discountTotal || 0) > 0);
  const discountTotal = discountedTransactions.reduce((sum, entry) => sum + Number(entry.discountTotal || 0), 0);
  const uniqueDays = new Set(history.map((entry) => transactionReportDate(entry))).size || 1;
  const itemCount = history.reduce((sum, entry) => sum + entry.items.reduce((inner, item) => inner + item.qty, 0), 0);
  const products = new Map();

  history.forEach((entry) => {
    entry.items.forEach((item) => {
      const key = item.name;
      const current = products.get(key) || { name: item.name, qty: 0, revenue: 0 };
      current.qty += item.qty;
      current.revenue += item.qty * item.price;
      products.set(key, current);
    });
  });

  const bestsellers = [...products.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 8);
  if (els.analyticsRevenueLabel) els.analyticsRevenueLabel.textContent = `Omset ${periodLabel}`;
  if (els.analyticsTunaiLabel) els.analyticsTunaiLabel.textContent = `Tunai ${periodLabel}`;
  if (els.analyticsQrisLabel) els.analyticsQrisLabel.textContent = `QRIS ${periodLabel}`;
  if (els.analyticsAverageLabel) els.analyticsAverageLabel.textContent = yearlyMode ? "Rata-rata / bulan jualan" : "Rata-rata / hari jualan";
  if (els.analyticsDiscountLabel) els.analyticsDiscountLabel.textContent = `Diskon ${periodLabel}`;
  els.monthRevenue.textContent = money(revenue);
  if (els.monthTunaiRevenue) els.monthTunaiRevenue.textContent = money(monthTunai);
  if (els.monthQrisRevenue) els.monthQrisRevenue.textContent = money(monthQris);
  if (els.monthDiscountTotal) els.monthDiscountTotal.textContent = money(discountTotal);
  if (els.monthDiscountCount) els.monthDiscountCount.textContent = `${discountedTransactions.length}`;
  els.avgDailyRevenue.textContent = money(Math.round(revenue / (yearlyMode ? Math.max(1, new Set(history.map((entry) => transactionReportMonth(entry))).size) : uniqueDays)));
  els.monthTransactions.textContent = String(history.length);
  els.monthItems.textContent = String(itemCount);
  els.bestsellerList.innerHTML = bestsellers.length
    ? bestsellers
        .map(
          (item, index) => `
            <article class="bestseller-row">
              <strong>${index + 1}</strong>
              <div><b>${item.name}</b><span>${item.qty} terjual · ${money(item.revenue)}</span></div>
            </article>
          `,
        )
        .join("")
    : `<div class="empty-state">Belum ada best seller di bulan ini.</div>`;

  renderSalesContribution(history, periodLabel);
  renderRevenueChart(history);
  renderDiscountVoucherList();
  renderDiscountAnalytics(discountedTransactions);
  renderIngredientOutSummary(ingredientUsage);
  renderInsights({ history, bestsellers, revenue, itemCount, staffDrinks });
  loadLandingViewCount();
}

async function loadLandingViewCount() {
  if (!els.landingViewCount) return;
  // Hanya fetch kalau elemen masih menampilkan placeholder (hindari request berulang)
  if (els.landingViewCount.textContent !== "—") return;
  try {
    const result = await postSupabaseAction("get-view-count");
    if (!result?.success) return;
    const count = Number(result.count) || 0;
    els.landingViewCount.textContent = count.toLocaleString("id-ID");
  } catch {
    // Diam saja kalau gagal — tidak krusial
  }
}

function renderIngredientOutSummary(ingredientUsage = []) {
  if (!els.ingredientOutList) return;
  if (!ingredientUsage.length) {
    els.ingredientOutList.innerHTML = `<div class="empty-state">Belum ada bahan baku keluar dari transaksi bulan ini.</div>`;
    return;
  }
  const grouped = ingredientUsage.reduce((map, item) => {
    const current = map.get(item.category) || [];
    current.push(item);
    map.set(item.category, current);
    return map;
  }, new Map());
  const preferred = ["Bean Kopi", "Susu / Creamer", "Sirup", "Bubuk / Powder", "Gula", "Packaging", "Lainnya"];
  els.ingredientOutList.innerHTML = [...grouped.entries()]
    .sort(([a], [b]) => {
      const ai = preferred.includes(a) ? preferred.indexOf(a) : preferred.indexOf("Lainnya");
      const bi = preferred.includes(b) ? preferred.indexOf(b) : preferred.indexOf("Lainnya");
      return ai - bi || a.localeCompare(b, "id-ID");
    })
    .map(([category, items]) => `
      <article class="ingredient-out-group">
        <div class="ingredient-out-group-head">
          <b>${escapeHtml(category)}</b>
          <span>${items.length} bahan</span>
        </div>
        <div class="ingredient-out-items">
          ${items.map((item) => `
            <div class="ingredient-out-row">
              <span>${escapeHtml(item.name)}</span>
              <strong>${quantityLabel(item.qty)} ${escapeHtml(item.unit || "")}</strong>
            </div>
          `).join("")}
        </div>
      </article>
    `)
    .join("");
}

let chartHoverIndex = -1;
let lastRevenueHistory = [];

function renderRevenueChart(history) {
  lastRevenueHistory = Array.isArray(history) ? history : [];
  const canvas = els.revenueChart;
  if (!canvas) return;
  attachRevenueChartListeners();

  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(640, Math.round((rect.width || 980) * dpr));
  const height = Math.round(360 * dpr);
  canvas.width = width;
  canvas.height = height;
  ctx.scale(dpr, dpr);

  const w = width / dpr;
  const h = height / dpr;
  const pad = { top: 32, right: 28, bottom: 42, left: 76 };
  const month = selectedMonth();
  const [year, monthIndex] = month.split("-").map(Number);
  const selectedYear = selectedAnalyticsYear();
  const daysInMonth = new Date(year, monthIndex, 0).getDate();
  const range = state.chartRange;
  const source = range === "daily"
    ? lastRevenueHistory
    : revenueTransactions(analyticsSourceForPeriod(`year:${selectedYear}`)).filter((entry) => transactionReportYear(entry) === String(selectedYear));
  const points = range !== "daily"
      ? Array.from({ length: 12 }, (_, index) => ({ label: new Date(selectedYear, index, 1).toLocaleDateString("id-ID", { month: "short" }), fullLabel: new Date(selectedYear, index, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" }), total: 0 }))
      : Array.from({ length: daysInMonth }, (_, index) => ({ label: String(index + 1), fullLabel: `${index + 1} ${new Date(year, monthIndex - 1, index + 1).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}`, total: 0 }));

  source.forEach((entry) => {
    if (range !== "daily") {
      const index = Number(transactionReportMonth(entry).slice(5, 7)) - 1;
      if (points[index]) points[index].total += entry.grandTotal;
      return;
    }
    const day = Number(transactionReportDate(entry).slice(8, 10));
    if (points[day - 1]) points[day - 1].total += entry.grandTotal;
  });

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#faf8ff";
  ctx.fillRect(0, 0, w, h);

  if (!source.length) {
    ctx.fillStyle = "#707692";
    ctx.font = "600 14px 'DM Sans', ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Belum ada data omset untuk rentang ini.", w / 2, h / 2);
    return;
  }

  const maxValue = Math.max(...points.map((entry) => entry.total), 1);
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const xFor = (index) => pad.left + (points.length === 1 ? 0 : (index / (points.length - 1)) * plotW);
  const yFor = (value) => pad.top + plotH - (value / maxValue) * plotH;

  // Grid Lines & Price Axis
  ctx.strokeStyle = "#e6e1f1";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#707692";
  ctx.font = "600 11px 'DM Mono', monospace";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i += 1) {
    const value = (maxValue / 4) * i;
    const y = yFor(value);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
    ctx.fillText(money(Math.round(value)).replace(/^Rp\s*/, ""), pad.left - 10, y + 4);
  }

  // X Axis Labels
  ctx.fillStyle = "#707692";
  ctx.font = "600 11.5px 'DM Sans', ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  points.forEach((entry, index) => {
    if (range !== "daily" || index === 0 || index === points.length - 1 || Number(entry.label) % 5 === 0) {
      ctx.fillText(entry.label, xFor(index), h - 14);
    }
  });

  // Soft Blue Gradient Area
  const gradient = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom);
  gradient.addColorStop(0, "rgba(0, 52, 155, 0.16)");
  gradient.addColorStop(1, "rgba(0, 52, 155, 0.01)");

  ctx.beginPath();
  points.forEach((entry, index) => {
    const x = xFor(index);
    const y = yFor(entry.total);
    if (index === 0) ctx.moveTo(x, y);
    else {
      const prevX = xFor(index - 1);
      const prevY = yFor(points[index - 1].total);
      const midX = (prevX + x) / 2;
      ctx.bezierCurveTo(midX, prevY, midX, y, x, y);
    }
  });
  ctx.lineTo(w - pad.right, h - pad.bottom);
  ctx.lineTo(pad.left, h - pad.bottom);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  // Smooth Blue Line
  ctx.beginPath();
  points.forEach((entry, index) => {
    const x = xFor(index);
    const y = yFor(entry.total);
    if (index === 0) ctx.moveTo(x, y);
    else {
      const prevX = xFor(index - 1);
      const prevY = yFor(points[index - 1].total);
      const midX = (prevX + x) / 2;
      ctx.bezierCurveTo(midX, prevY, midX, y, x, y);
    }
  });
  ctx.strokeStyle = "#00349b";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Points on line
  points.forEach((entry, index) => {
    if (!entry.total) return;
    const isHovered = chartHoverIndex === index;
    ctx.beginPath();
    ctx.arc(xFor(index), yFor(entry.total), isHovered ? 6 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#00349b";
    ctx.fill();
    ctx.strokeStyle = "#faf8ff";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Interactive Hover / Touch Tooltip
  if (chartHoverIndex >= 0 && chartHoverIndex < points.length) {
    const activeEntry = points[chartHoverIndex];
    const activeX = xFor(chartHoverIndex);
    const activeY = yFor(activeEntry.total);

    // Vertical dashed guideline
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "rgba(0, 52, 155, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.moveTo(activeX, pad.top);
    ctx.lineTo(activeX, h - pad.bottom);
    ctx.stroke();
    ctx.restore();

    // Measure text for tooltip box
    const textDate = activeEntry.fullLabel || activeEntry.label;
    const textMoney = money(activeEntry.total);
    ctx.font = "700 12px 'DM Mono', monospace";
    const moneyWidth = ctx.measureText(textMoney).width;
    ctx.font = "600 11px 'DM Sans', system-ui";
    const dateWidth = ctx.measureText(textDate).width;
    const tooltipW = Math.max(moneyWidth, dateWidth) + 24;
    const tooltipH = 46;
    let tipX = activeX - tooltipW / 2;
    if (tipX < pad.left) tipX = pad.left;
    if (tipX + tooltipW > w - pad.right) tipX = w - pad.right - tooltipW;
    let tipY = activeY - tooltipH - 12;
    if (tipY < pad.top) tipY = activeY + 14;

    // Tooltip Container
    ctx.fillStyle = "#101426";
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(tipX, tipY, tooltipW, tooltipH, 8);
    } else {
      ctx.rect(tipX, tipY, tooltipW, tooltipH);
    }
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Tooltip Texts
    ctx.textAlign = "center";
    ctx.fillStyle = "#a9b8e8";
    ctx.font = "600 10.5px 'DM Sans', system-ui";
    ctx.fillText(textDate, tipX + tooltipW / 2, tipY + 16);

    ctx.fillStyle = "#faf8ff";
    ctx.font = "700 13px 'DM Mono', monospace";
    ctx.fillText(textMoney, tipX + tooltipW / 2, tipY + 34);
  }
}

function attachRevenueChartListeners() {
  if (!els.revenueChart || els.revenueChart.dataset.hasListeners) return;
  els.revenueChart.dataset.hasListeners = "true";

  const getPointsCount = () => {
    const month = selectedMonth();
    const [year, monthIndex] = month.split("-").map(Number);
    return state.chartRange === "daily" ? new Date(year, monthIndex, 0).getDate() : 12;
  };

  const handlePointer = (event) => {
    const canvas = els.revenueChart;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = event.clientX || event.touches?.[0]?.clientX || 0;
    const x = clientX - rect.left;
    const padLeft = 76;
    const padRight = 28;
    const plotW = rect.width - padLeft - padRight;
    if (x < padLeft - 10 || x > rect.width - padRight + 10 || plotW <= 0) {
      if (chartHoverIndex !== -1) {
        chartHoverIndex = -1;
        renderRevenueChart(lastRevenueHistory);
      }
      return;
    }
    const count = getPointsCount();
    const ratio = Math.max(0, Math.min(1, (x - padLeft) / plotW));
    const nextIndex = Math.round(ratio * (count - 1));
    if (nextIndex !== chartHoverIndex) {
      chartHoverIndex = nextIndex;
      renderRevenueChart(lastRevenueHistory);
    }
  };

  els.revenueChart.addEventListener("mousemove", handlePointer);
  els.revenueChart.addEventListener("touchmove", handlePointer, { passive: true });
  els.revenueChart.addEventListener("touchstart", handlePointer, { passive: true });
  els.revenueChart.addEventListener("mouseleave", () => {
    if (chartHoverIndex !== -1) {
      chartHoverIndex = -1;
      renderRevenueChart(lastRevenueHistory);
    }
  });
}

function renderInsights({ history, bestsellers, revenue, itemCount, staffDrinks = [] }) {
  if (!els.insightList) return;
  const top = bestsellers[0];
  const avgTransaction = history.length ? Math.round(revenue / history.length) : 0;
  const boothCount = history.filter((entry) => entry.boothCode || entry.boothPackage !== "none").length;
  const activeDays = new Set(history.map((entry) => transactionReportDate(entry))).size;
  const staffValue = staffDrinks.reduce((sum, entry) => sum + Number(entry.originalTotal || entry.subtotal || 0), 0);
  const insights = top
    ? [
        { label: "Menu terkuat", value: top.name, detail: `${top.qty} terjual dengan omset ${money(top.revenue)}.` },
        { label: "Rata-rata transaksi", value: money(avgTransaction), detail: `${history.length} transaksi dari ${activeDays || 0} hari jualan.` },
        { label: "Kontribusi photobooth", value: `${boothCount} transaksi`, detail: boothCount ? "Kode akses otomatis dibuat saat checkout." : "Belum ada sesi photobooth di bulan ini." },
        { label: "Konsumsi crew", value: `${staffDrinks.length} Staff Drink`, detail: `${money(staffValue)} nilai konsumsi, tidak masuk omzet.` },
      ]
    : [
        { label: "Belum ada data", value: "Mulai checkout", detail: "Best seller dan evaluasi akan muncul setelah ada transaksi." },
        { label: "Item terjual", value: String(itemCount), detail: "Jumlah item mengikuti semua transaksi bulan terpilih." },
        { label: "Konsumsi crew", value: `${staffDrinks.length} Staff Drink`, detail: `${money(staffValue)} nilai konsumsi, tidak masuk omzet.` },
      ];

  els.insightList.innerHTML = insights
    .map(
      (item) => `
        <article class="insight-card">
          <p class="eyebrow">${item.label}</p>
          <strong>${item.value}</strong>
          <span>${item.detail}</span>
        </article>
      `,
    )
    .join("");
}

function resetMenuForm() {
  els.menuId.value = "";
  els.menuName.value = "";
  els.menuCategory.value = "";
  els.menuCategoryCustom.value = "";
  els.menuPrice.value = "";
  els.menuImage.value = "";
  els.menuImageFile.value = "";
  if (els.menuPrintLabel) {
    els.menuPrintLabel.checked = true;
  }
  if (els.menuActive) {
    els.menuActive.checked = true;
  }
  els.menuImagePreview.innerHTML = "Belum ada gambar";
  renderMenuCategoryOptions("");
  renderRecipeRows("");
}

function setMenuImagePreview(src) {
  els.menuImage.value = src || "";
  els.menuImagePreview.innerHTML = src ? `<img src="${src}" alt="Preview gambar menu" />` : "Belum ada gambar";
}

function readMenuImageFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    toast("File gambar tidak valid.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const size = 320;
      const ratio = image.width / image.height;
      canvas.width = ratio >= 1 ? size : Math.round(size * ratio);
      canvas.height = ratio >= 1 ? Math.round(size / ratio) : size;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      setMenuImagePreview(canvas.toDataURL("image/jpeg", 0.82));
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function setMenuSaveState(isSaving, text = "Menyimpan...") {
  state.menuSaving = isSaving;
  els.menuForm?.classList.toggle("is-saving", isSaving);
  if (els.menuSubmitBtn) {
    els.menuSubmitBtn.disabled = isSaving;
    els.menuSubmitBtn.textContent = isSaving ? text : "Simpan Menu";
  }
}

async function persistMenuSettings() {
  if (!navigator.onLine) {
    toast("Menu tersimpan lokal. Akan sync saat online.");
    return false;
  }
  const synced = await syncMenuToCloud({ force: true });
  if (synced) {
    await pullSettingsFromSupabase({ render: false, force: true });
  }
  return synced;
}

async function saveMenu(event) {
  event.preventDefault();
  if (state.menuSaving) return;
  const menu = getMenu();
  syncMenuCategoryField();
  const recipes = getRecipes();
  const data = {
    id: els.menuId.value || idFromName(els.menuName.value),
    name: els.menuName.value.trim(),
    category: els.menuCategory.value.trim(),
    price: parseRupiah(els.menuPrice.value),
    image: els.menuImage.value,
    printLabel: els.menuPrintLabel ? els.menuPrintLabel.checked : false,
    active: els.menuActive ? els.menuActive.checked : true,
  };

  if (!data.name || !data.category || data.price < 0) {
    toast("Nama, kategori, dan harga perlu diisi.");
    return;
  }

  const recipeRows = collectRecipeRows();
  if (!recipeRows) return;

  const index = menu.findIndex((item) => item.id === data.id);
  if (index >= 0) menu[index] = { ...menu[index], ...data };
  else menu.push({ ...data, createdAt: Date.now() });

  if (recipeRows.length) recipes[data.id] = recipeRows;
  else delete recipes[data.id];
  writeMenu(menu);
  saveRecipes(recipes);
  markSettingsDirty();
  setMenuSaveState(true);
  try {
    const synced = await persistMenuSettings();
    resetMenuForm();
    state.category = "Semua";
    state.menuEditCategory = data.category || "Semua";
    renderAll();
    toast(synced ? "Menu tersimpan dan tersinkron." : "Menu tersimpan lokal.");
  } catch (error) {
    renderAll();
    toast("Menu tersimpan lokal, tapi sync cloud belum berhasil.");
  } finally {
    setMenuSaveState(false);
  }
}

function savePurchase(event) {
  event.preventDefault();
  if (!isOwner()) {
    toast("Set harga bahan baku hanya untuk Owner.");
    return;
  }
  const itemName = els.purchaseMenuId.value.trim();
  syncIngredientCategoryField();
  const category = els.ingredientCategory?.value.trim() || "Lainnya";
  const unit = els.ingredientUnit.value.trim();
  const qty = Number(els.purchaseQty.value || 0);
  const cost = parseRupiah(els.purchaseCost.value);
  const editingId = els.purchaseForm.dataset.editingStockId || "";

  if (!itemName || !category || !unit || !Number.isFinite(qty) || qty <= 0 || cost <= 0) {
    toast("Nama bahan, kategori, jumlah, satuan, dan harga total perlu diisi.");
    return;
  }

  const inventory = getInventory();
  const ingredientId = editingId || stableIdFromName(itemName);
  const current = inventory[ingredientId] || {};
  inventory[ingredientId] = {
    ...current,
    name: itemName,
    category,
    unit,
    stock: Number(current.stock || 0),
    buyPrice: cost / qty,
    updatedAt: new Date().toISOString(),
  };
  saveLocalInventoryChange(inventory);

  delete els.purchaseForm.dataset.editingStockId;
  const submitBtn = els.purchaseForm.querySelector("button[type=submit]");
  if (submitBtn) submitBtn.textContent = "Simpan Harga Bahan";
  els.purchaseMenuId.value = "";
  els.purchaseQty.value = "";
  els.ingredientUnit.value = "gram";
  els.purchaseCost.value = "";
  if (els.ingredientCategory) els.ingredientCategory.value = category;
  renderIngredientCategoryOptions(category);
  renderAll();
  syncInventoryToCloud().catch(() => null);
  toast(`Bahan "${itemName}" tersimpan.`);
}


async function startCamera() {
  if (!els.boothVideo) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    toast("Browser ini belum mendukung kamera.");
    return;
  }

  try {
    state.boothStream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false });
    els.boothVideo.srcObject = state.boothStream;
    els.cameraPlaceholder.hidden = true;
    els.boothStatus.textContent = "Kamera aktif";
    els.boothStatus.className = "status-pill ok";
  } catch {
    els.boothStatus.textContent = "Izin kamera ditolak";
    els.boothStatus.className = "status-pill bad";
    toast("Kamera belum bisa diakses. Cek izin kamera browser.");
  }
}

function drawBoothCanvas() {
  const canvas = els.boothCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#faf8ff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#171717";
  ctx.font = "700 34px system-ui";
  ctx.fillText("Kopi Migi", 44, 58);
  ctx.font = "500 22px system-ui";
  ctx.fillText(new Date().toLocaleString("id-ID"), 44, 92);

  const slots = [
    [44, 122],
    [374, 122],
    [44, 554],
    [374, 554],
  ];

  slots.forEach(([x, y], index) => {
    ctx.fillStyle = "#f3f3f1";
    ctx.fillRect(x, y, 302, 392);
    const image = state.boothPhotos[index];
    if (!image) return;
    ctx.drawImage(image, x, y, 302, 392);
  });

  ctx.fillStyle = "#171717";
  ctx.font = "700 26px system-ui";
  ctx.fillText(els.boothCustomer.value.trim() || "Walk-in", 44, 1002);
  ctx.font = "500 20px system-ui";
  ctx.fillText(`Paket ${els.boothSessionPackage.value}`, 44, 1034);
}

function capturePhoto() {
  if (!els.boothVideo) return;
  if (!state.boothStream) {
    toast("Aktifkan kamera dulu.");
    return;
  }

  const image = new Image();
  const capture = document.createElement("canvas");
  capture.width = 302;
  capture.height = 392;
  const ctx = capture.getContext("2d");
  const video = els.boothVideo;
  const sourceRatio = video.videoWidth / video.videoHeight;
  const targetRatio = capture.width / capture.height;
  let sx = 0;
  let sy = 0;
  let sw = video.videoWidth;
  let sh = video.videoHeight;

  if (sourceRatio > targetRatio) {
    sw = video.videoHeight * targetRatio;
    sx = (video.videoWidth - sw) / 2;
  } else {
    sh = video.videoWidth / targetRatio;
    sy = (video.videoHeight - sh) / 2;
  }

  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, capture.width, capture.height);
  image.onload = () => {
    state.boothPhotos.push(image);
    if (state.boothPhotos.length > 4) state.boothPhotos.shift();
    els.photoCount.textContent = String(state.boothPhotos.length);
    drawBoothCanvas();
  };
  image.src = capture.toDataURL("image/jpeg", 0.92);
}

function resetBooth() {
  if (!els.boothCanvas) return;
  state.boothPhotos = [];
  els.photoCount.textContent = "0";
  drawBoothCanvas();
}

function downloadBooth() {
  if (!els.boothCanvas) return;
  if (!state.boothPhotos.length) {
    toast("Belum ada foto untuk didownload.");
    return;
  }

  drawBoothCanvas();
  const dataUrl = els.boothCanvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `photobooth-${Date.now()}.png`;
  link.click();

  const sessions = getBoothSessions();
  sessions.unshift({
    id: `PB-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    customer: els.boothCustomer.value.trim() || "Walk-in",
    package: els.boothSessionPackage.value,
    status: "Selesai",
    image: dataUrl,
  });
  writeJson(storageKeys.booth, sessions.slice(0, 50));
  renderBoothQueue();
  toast("Hasil photobooth tersimpan di riwayat lokal.");
}

function renderBoothQueue() {
  const sessions = getBoothSessions();
  const latest = sessions.find((session) => session.status !== "Selesai");
  if (els.latestBoothCode) {
    els.latestBoothCode.textContent = state.pendingBoothCode || latest?.id || "Belum ada";
  }
  if (!els.boothQueue) return;
  els.boothQueue.innerHTML = sessions.length
    ? sessions
        .slice(0, 8)
        .map(
          (session) => `
            <article class="history-card compact-card">
              <div>
                <strong>${session.customer} · ${session.package}</strong>
                <p>${new Date(session.createdAt).toLocaleString("id-ID")} · ${session.status}</p>
              </div>
            </article>
          `,
        )
        .join("")
    : `<div class="empty-state">Belum ada antrian photobooth.</div>`;
}

function renderAll() {
  updateClock();
  renderCategories();
  renderMenuCategoryOptions();
  renderRecipeOptions();
  renderMenuGrid();
  renderMenuTable();
  renderCart();
  renderAnalytics();
  renderHistory();
  renderOrders();
  renderInventory();
  renderCashflow();
  renderBoothQueue();
  drawBoothCanvas();
  syncCfExpenseNoteField();
  renderWifiReceiptSettings();
  renderClosingChecklistSettings();
  renderPendingSync();
  renderEmployeeRolesControls();
  renderStaffView();
  updateLabelPreview();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  const register = () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        // Cek update di background
        registration.update().catch(() => null);

        // Saat SW baru ditemukan (updatefound), tunggu sampai installed
        // lalu langsung kirim SKIP_WAITING agar activate segera
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              // Ada SW baru yang waiting — suruh langsung ambil alih
              newWorker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      })
      .catch((err) => {
        console.warn("Service Worker registration failed:", err);
        toast("Service worker belum aktif. Coba refresh saat online.");
      });
  };

  if (document.readyState === "complete") {
    register();
  } else {
    window.addEventListener("load", register);
  }

  // Saat SW baru aktif (controllerchange), reload halaman otomatis
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
}

// ─── Kehadiran & Absensi Crew ───────────────────────────────────────────

function shiftEndTime(shift) {
  return normalizeShift(shift) === "Shift 1" ? "17:00" : "23:00";
}

function shiftStartTime(shift) {
  return normalizeShift(shift) === "Shift 1" ? "10:00" : "17:00";
}

function getAttendanceForDate(dateStr) {
  const roster = getEmployeeRoster();
  const assignments = todayShiftAssignments(dateStr);
  const result = [];
  roster.forEach((name) => {
    const employeeId = assignmentEmployeeId(name);
    const assignment = assignments.find(
      (a) => (a.employeeId || assignmentEmployeeId(a.employee)) === employeeId,
    );
    const onLeave = isEmployeeOnLeave(name);
    if (assignment) {
      result.push({
        name,
        shift: assignment.shift || "",
        loginAt: assignment.loginAt || "",
        dutyRole: assignment.dutyRole || "",
        status: "hadir",
      });
    } else {
      result.push({
        name,
        shift: "",
        loginAt: "",
        dutyRole: "",
        status: onLeave ? "libur" : "belum",
      });
    }
  });
  return result;
}

function getAttendanceSummary(startDate, endDate) {
  const roster = getEmployeeRoster();
  const summary = Object.fromEntries(
    roster.map((name) => [name, { name, shift1: 0, shift2: 0, total: 0 }]),
  );
  const start = new Date(startDate);
  const end = new Date(endDate);
  end.setHours(23, 59, 59);
  if (isNaN(start) || isNaN(end) || start > end) return Object.values(summary);
  const cursor = new Date(start);
  while (cursor <= end) {
    const dateStr = dateKey(cursor);
    getAttendanceForDate(dateStr).forEach(({ name, shift, status }) => {
      if (!summary[name] || status !== "hadir") return;
      summary[name].total++;
      if (normalizeShift(shift) === "Shift 1") summary[name].shift1++;
      else summary[name].shift2++;
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return Object.values(summary);
}

function initStaffDateRange() {
  const fromInput = document.querySelector("#staffDateFrom");
  const toInput = document.querySelector("#staffDateTo");
  if (!fromInput || !toInput) return;
  const history = getHistory();
  const latestDateStr = (history.length > 0 && history[0]) ? (transactionReportDate(history[0]) || dateKey()) : dateKey();
  const latestDate = new Date(`${latestDateStr}T12:00:00`);
  const firstOfMonth = new Date(latestDate.getFullYear(), latestDate.getMonth(), 1);
  fromInput.value = dateKey(firstOfMonth);
  toInput.value = dateKey(latestDate);
}

function applyStaffPresetRange(preset) {
  const fromInput = document.querySelector("#staffDateFrom");
  const toInput = document.querySelector("#staffDateTo");
  if (!fromInput || !toInput) return;
  const today = new Date();
  let fromDate = new Date(today);
  if (preset === "7days") {
    fromDate.setDate(today.getDate() - 6);
  } else {
    // month default
    fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
  }
  fromInput.value = dateKey(fromDate);
  toInput.value = dateKey(today);

  document.querySelectorAll(".staff-preset-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.rangePreset === preset);
  });
  renderStaffSummary();
}

function renderStaffTodayAttendance() {
  const container = document.querySelector("#staffTodayTable");
  const todayLabel = document.querySelector("#staffTodayDate");
  if (!container) return;
  const ownerView = isOwner();
  const today = dateKey();
  if (todayLabel) {
    todayLabel.textContent = new Date().toLocaleDateString("id-ID", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    });
  }
  const attendance = getAttendanceForDate(today);
  if (!attendance.length) {
    container.innerHTML = `<div class="empty-state">Belum ada crew terdaftar.</div>`;
    return;
  }
  container.innerHTML = `
    <div class="attendance-table${ownerView ? " attendance-table--owner" : ""}">
      <div class="attendance-header">
        <span><i class="ph ph-user"></i> Crew</span>
        <span><i class="ph ph-calendar-check"></i> Shift</span>
        <span><i class="ph ph-sign-in"></i> Jam Masuk</span>
        <span><i class="ph ph-sign-out"></i> Jam Keluar</span>
        <span><i class="ph ph-shield-check"></i> Status</span>
        ${ownerView ? `<span><i class="ph ph-arrow-counter-clockwise"></i> Reset</span>` : ""}
      </div>
      ${attendance.map(({ name, shift, loginAt, status }) => {
        const initial = escapeHtml((name || "?").charAt(0).toUpperCase());
        const loginTime = loginAt
          ? new Date(loginAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
          : "-";
        const outTime = shift ? shiftEndTime(shift) : "-";
        
        let badgeHtml = "";
        if (status === "libur") {
          badgeHtml = `<span class="att-badge att-badge--leave"><i class="ph ph-palm-tree"></i> Libur</span>`;
        } else if (status === "hadir") {
          const shiftCls = normalizeShift(shift) === "Shift 1" ? "att-badge--shift1" : "att-badge--shift2";
          const iconCls = normalizeShift(shift) === "Shift 1" ? "ph-sun" : "ph-moon";
          badgeHtml = `<span class="att-badge ${shiftCls}"><i class="ph ${iconCls}"></i> ${escapeHtml(shift || "Hadir")}</span>`;
        } else {
          badgeHtml = `<span class="att-badge att-badge--absent"><i class="ph ph-clock"></i> Belum masuk</span>`;
        }

        return `<div class="attendance-row">
          <div class="att-user-cell">
            <span class="att-avatar">${initial}</span>
            <span class="att-name">${escapeHtml(name)}</span>
          </div>
          <span class="att-shift-text">${shift ? escapeHtml(shift) : "-"}</span>
          <span class="att-time-text">${loginTime}</span>
          <span class="att-time-text">${outTime}</span>
          <div>${badgeHtml}</div>
          ${ownerView ? `<div><button type="button" class="secondary-button compact danger-text" data-reset-crew="${escapeHtml(name)}" title="Reset kehadiran ${escapeHtml(name)}"><i class="ph ph-arrow-counter-clockwise"></i></button></div>` : ""}
        </div>`;
      }).join("")}
    </div>
  `;
}

function renderStaffSummary() {
  const container = document.querySelector("#staffSummaryTable");
  if (!container) return;
  const fromInput = document.querySelector("#staffDateFrom");
  const toInput = document.querySelector("#staffDateTo");
  if (!fromInput?.value || !toInput?.value) {
    container.innerHTML = `<div class="empty-state">Pilih rentang tanggal lalu tekan Tampilkan.</div>`;
    return;
  }
  const summary = getAttendanceSummary(fromInput.value, toInput.value);
  if (!summary.length) {
    container.innerHTML = `<div class="empty-state">Belum ada crew terdaftar.</div>`;
    return;
  }
  const fromLabel = new Date(fromInput.value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const toLabel = new Date(toInput.value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  container.innerHTML = `
    <div class="staff-period-bar">
      <i class="ph ph-calendar"></i>
      <span>Periode Rekap: <strong>${fromLabel} – ${toLabel}</strong></span>
    </div>
    <div class="staff-summary-grid">
      ${summary.map(({ name, shift1, shift2, total }) => {
        const initial = escapeHtml((name || "?").charAt(0).toUpperCase());
        return `
        <div class="staff-summary-card">
          <div class="staff-summary-head">
            <div class="staff-summary-user">
              <span class="staff-avatar">${initial}</span>
              <strong class="staff-summary-name">${escapeHtml(name)}</strong>
            </div>
            <div class="staff-total-pill" title="Total Shift Bertugas">
              <i class="ph ph-check-square-offset"></i> ${total} Shift
            </div>
          </div>
          <div class="staff-summary-stats">
            <div class="staff-stat staff-stat--total">
              <i class="ph ph-calendar-check"></i>
              <span class="staff-stat-value">${total}</span>
              <span class="staff-stat-label">Total Shift</span>
            </div>
            <div class="staff-stat staff-stat--shift1">
              <i class="ph ph-sun"></i>
              <span class="staff-stat-value">${shift1}</span>
              <span class="staff-stat-label">Shift 1</span>
            </div>
            <div class="staff-stat staff-stat--shift2">
              <i class="ph ph-moon"></i>
              <span class="staff-stat-value">${shift2}</span>
              <span class="staff-stat-label">Shift 2</span>
            </div>
          </div>
        </div>
      `;
      }).join("")}
    </div>
  `;
}

function renderStaffView() {
  renderStaffTodayAttendance();
  renderStaffSummary();
}

// ─────────────────────────────────────────────────────────────────────────────

async function renderDeviceMonitor() {
  const container = document.querySelector("#activeDevicesContainer");
  if (!container || !isOwner()) return;

  container.innerHTML = `<div class="empty-state">Memuat perangkat terhubung...</div>`;
  try {
    // Pastikan presence device sendiri ter-update sebelum mengambil daftar terbaru
    await updateDevicePresence().catch(() => null);

    const result = await postSupabaseAction("list-devices");
    if (!result?.success || !Array.isArray(result.devices)) {
      container.innerHTML = `<div class="empty-state">Gagal memuat perangkat: ${escapeHtml(result?.error || "Koneksi bermasalah")}</div>`;
      return;
    }

    const currentDevId = ensureDeviceId();
    const now = Date.now();
    const devices = result.devices;

    if (!devices.length) {
      container.innerHTML = `<div class="empty-state">Tidak ada perangkat aktif terdeteksi.</div>`;
      return;
    }

    container.innerHTML = `
      <div class="attendance-table">
        <div class="attendance-header" style="grid-template-columns: 2fr 1.5fr 1.5fr 1fr;">
          <span><i class="ph ph-desktop"></i> Perangkat / Device</span>
          <span><i class="ph ph-user"></i> Petugas</span>
          <span><i class="ph ph-clock"></i> Terakhir Aktif</span>
          <span><i class="ph ph-gear"></i> Aksi</span>
        </div>
        ${devices.map((dev) => {
          const isCurrent = dev.deviceId === currentDevId;
          const lastSeenDate = dev.lastSeenAt ? new Date(dev.lastSeenAt) : null;
          const diffMinutes = lastSeenDate ? Math.floor((now - lastSeenDate.getTime()) / 60000) : 999;
          const isOnline = diffMinutes < 3;
          const timeText = lastSeenDate
            ? diffMinutes < 1
              ? "Baru saja"
              : `${diffMinutes} mnt lalu`
            : "-";
          
          let uaShort = "Perangkat Web";
          if (dev.userAgent) {
            const ua = dev.userAgent;
            const isAndroid = /android/i.test(ua);
            const isIOS = /iphone|ipad|ipod/i.test(ua);
            const isMac = /mac/i.test(ua);
            const isWin = /windows/i.test(ua);
            const isChrome = /chrome|crios/i.test(ua) && !/edg/i.test(ua);
            const isSafari = /safari/i.test(ua) && !/chrome/i.test(ua);
            const isFirefox = /firefox|fxios/i.test(ua);
            
            const b = isChrome ? "Chrome" : isSafari ? "Safari" : isFirefox ? "Firefox" : "Browser";
            const os = isAndroid ? "Android" : isIOS ? "iOS" : isMac ? "macOS" : isWin ? "Windows" : "";
            uaShort = [b, os].filter(Boolean).join(" · ") || "Perangkat Web";
          }

          const statusDot = isOnline ? "🟢 Online" : "⚪ Offline";
          const roleLabel = dev.role === "owner" ? `<span style="color:var(--accent); font-weight:bold; font-size:11px;"> (Owner)</span>` : "";

          return `
            <div class="attendance-row" style="grid-template-columns: 2fr 1.5fr 1.5fr 1fr;">
              <div class="att-user-cell">
                <span class="att-avatar"><i class="ph ph-device-mobile"></i></span>
                <div>
                  <strong class="att-name" style="font-size: 13px;">${escapeHtml(uaShort)}</strong>
                  <span style="font-size: 10px; color: var(--muted); display: block;">ID: ${escapeHtml((dev.deviceId || "").slice(0, 12))}... ${isCurrent ? "(Device Ini)" : ""}</span>
                </div>
              </div>
              <span class="att-shift-text">${escapeHtml(dev.employee || "Tanpa Nama")}${roleLabel}</span>
              <div>
                <span class="att-time-text" style="display: block;">${timeText}</span>
                <small style="font-size: 10px; color: var(--muted);">${statusDot}</small>
              </div>
              <div>
                ${isCurrent 
                  ? `<span class="att-badge att-badge--shift1">Device Ini</span>` 
                  : `<button type="button" class="secondary-button compact danger-text" data-force-logout="${escapeHtml(dev.deviceId)}"><i class="ph ph-power"></i> Keluar</button>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state">Gagal memuat data perangkat: ${escapeHtml(err.message)}</div>`;
  }
}

async function forceLogoutDeviceAction(deviceId) {
  if (!isOwner() || !deviceId) return;
  if (!confirm("Apakah Anda yakin ingin mengeluarkan (force logout) perangkat ini?")) return;

  try {
    const result = await postSupabaseAction("force-logout-device", { deviceId });
    if (result?.success) {
      toast("Perangkat berhasil dikeluarkan.");
      renderDeviceMonitor();
    } else {
      toast(result?.error || "Gagal mengeluarkan perangkat.");
    }
  } catch (err) {
    toast(`Gagal force logout: ${err.message}`);
  }
}

function setActiveView(viewName, { persist = true } = {}) {
  if ((viewName === "cashflow" || viewName === "staff" || viewName === "marketing") && !isOwner()) {
    viewName = "pos";
  }
  const target = document.querySelector(`#view-${viewName}`);
  const tab = [...els.tabs].find((entry) => entry.dataset.view === viewName);
  if (!target || !tab) return false;
  els.tabs.forEach((entry) => entry.classList.remove("active"));
  els.views.forEach((view) => view.classList.remove("active"));
  tab.classList.add("active");
  target.classList.add("active");
  if (persist) localStorage.setItem(storageKeys.activeView, viewName);
  if (viewName === "stock") {
    renderInventory();
    pullInventoryFromSupabase({ render: true }).catch(() => null);
  }
  if (viewName === "menu") {
    renderRecipeOptions();
    renderMenuTable();
  }
  if (viewName === "settings") {
    updateLabelPreview();
    if (isOwner()) renderDeviceMonitor();
    if (navigator.onLine) {
      pullSettingsFromSupabase({ render: false }).catch(() => null);
    }
  }
  if (viewName === "cashflow") {
    refreshCashflowSalesForSelection({ silent: true }).then((loaded) => {
      if (!loaded) renderCashflow();
    });
  }
  if (viewName === "analytics") {
    refreshAnalyticsPeriod({ silent: true }).then((loaded) => {
      if (!loaded) renderAnalytics();
    });
  }
  if (viewName === "staff") {
    initStaffDateRange();
    renderStaffView();
  }
  if (viewName === "marketing" && typeof window._renderMarketingView === "function") {
    window._renderMarketingView();
  }
  return true;
}

function restoreActiveView() {
  const savedView = localStorage.getItem(storageKeys.activeView);
  if (savedView) setActiveView(savedView, { persist: false });
}

els.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    setActiveView(tab.dataset.view);
  });
});

els.printerToggle.addEventListener("click", (event) => {
  event.stopPropagation();
  togglePrinterDropdown();
});

els.printerDropdown.addEventListener("click", (event) => {
  event.stopPropagation();
});

document.addEventListener("click", () => {
  togglePrinterDropdown(false);
});

els.connectPrinter.addEventListener("click", connectPrinter);

// Tombol Sambungkan Printer di dalam modal order \u2014 trigger koneksi lalu update banner
// Icon printer struk di header modal — klik untuk sambungkan
els.receiptPrinterWarningBtn?.addEventListener("click", async () => {
  await connectPrinter();
  syncReceiptPrinterWarning();
});

// Icon printer label di header modal — informatif saja (cetak ulang dari tab Order)
els.labelPrinterWarningBtn?.addEventListener("click", () => {
  toast("Label bisa dicetak ulang dari tab Order setelah printer label tersambung.");
});
els.fullscreenToggle?.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", syncFullscreenButton);

els.categoryTabs.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  renderCategories();
  renderMenuGrid();
});

els.openCustomOrder?.addEventListener("click", openCustomOrderModal);
els.cancelCustomOrder?.addEventListener("click", closeCustomOrderModal);
els.customOrderCancelBtn?.addEventListener("click", closeCustomOrderModal);
els.customOrderIngredient?.addEventListener("change", syncCustomOrderIngredientUnit);
els.customOrderIngredient2?.addEventListener("change", syncCustomOrderIngredientUnit);
els.customOrderIngredientQty?.addEventListener("input", syncCustomOrderIngredientUnit);
els.customOrderIngredientQty2?.addEventListener("input", syncCustomOrderIngredientUnit);
els.customOrderAddSecondBean?.addEventListener("click", () => toggleCustomOrderSecondBean(true));
els.customOrderRemoveSecondBean?.addEventListener("click", () => toggleCustomOrderSecondBean(false));

els.customOrderForm?.addEventListener("submit", addCustomOrderToCart);

els.itemCustomForm?.addEventListener("submit", saveItemCustomization);
els.closeItemCustom?.addEventListener("click", closeItemCustomModal);
const handleSegmentedClick = (event) => {
  const btn = event.target.closest("button[data-value]");
  if (!btn) return;
  const parent = btn.parentElement;
  parent.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
  if (parent.id === "customTemp") syncCustomIceVisibility();
};
function syncCustomIceVisibility() {
  const isIce = els.customTemp?.querySelector("button.active")?.dataset.value === "ICE";
  if (els.customIceGroup) els.customIceGroup.hidden = !isIce;
}
els.customTemp?.addEventListener("click", handleSegmentedClick);
els.customIce?.addEventListener("click", handleSegmentedClick);
els.customSugar?.addEventListener("click", handleSegmentedClick);
els.customSize?.addEventListener("click", handleSegmentedClick);
els.customApplyTarget?.addEventListener("click", handleSegmentedClick);

els.ingredientCategorySelect?.addEventListener("change", syncIngredientCategoryField);
els.ingredientCategoryCustom?.addEventListener("input", syncIngredientCategoryField);
els.stockCategoryTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-stock-category]");
  if (!button) return;
  state.stockCategory = button.dataset.stockCategory;
  renderInventory();
});

els.menuGrid.addEventListener("click", (event) => {
  const decrease = event.target.closest("[data-menu-decrease]");
  if (decrease) {
    event.stopPropagation();
    changeQty(decrease.dataset.menuDecrease, -1);
    return;
  }
  const increase = event.target.closest("[data-menu-increase]");
  if (increase) {
    event.stopPropagation();
    changeQty(increase.dataset.menuIncrease, 1);
    return;
  }
  const button = event.target.closest(".menu-card");
  if (!button) return;
  addToCart(button.dataset.id);
});

els.menuGrid.addEventListener("keydown", (event) => {
  if (!["Enter", " "].includes(event.key)) return;
  const card = event.target.closest(".menu-card");
  if (!card) return;
  event.preventDefault();
  addToCart(card.dataset.id);
});

els.cartList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "customize-dropdown") {
    // Toggle the inline per-unit panel
    const itemId = button.dataset.id;
    const panel = els.cartList.querySelector(`#cup-dd-${itemId}`);
    if (!panel) return;
    const isOpen = !panel.hidden;
    // Close all other panels first
    els.cartList.querySelectorAll(".cup-unit-panel").forEach((p) => { p.hidden = true; });
    els.cartList.querySelectorAll(".cart-item-edit-btn.has-dropdown").forEach((btn) => btn.classList.remove("dd-open"));
    if (!isOpen) {
      panel.hidden = false;
      button.classList.add("dd-open");
    }
  } else if (action === "customize-unit") {
    const itemId = button.dataset.id;
    const unitIndex = Number(button.dataset.unit);
    splitAndCustomizeUnit(itemId, unitIndex);
    els.cartList.querySelectorAll(".cup-unit-panel").forEach((p) => { p.hidden = true; });
    els.cartList.querySelectorAll(".cart-item-edit-btn.has-dropdown").forEach((btn) => btn.classList.remove("dd-open"));
  } else if (action === "customize") {
    els.cartList.querySelectorAll(".cup-unit-panel").forEach((p) => { p.hidden = true; });
    els.cartList.querySelectorAll(".cart-item-edit-btn.has-dropdown").forEach((btn) => btn.classList.remove("dd-open"));
    currentCustomizingUnitIndex = -1; // Edit semua unit
    openItemCustomModal(button.dataset.id);
  } else {
    changeQty(button.dataset.id, action === "increase" ? 1 : -1);
  }
});

// Close panels when clicking outside the cart list
document.addEventListener("click", (event) => {
  if (!event.target.closest("#cartList")) {
    els.cartList?.querySelectorAll(".cup-unit-panel").forEach((p) => { p.hidden = true; });
    els.cartList?.querySelectorAll(".cart-item-edit-btn.has-dropdown").forEach((btn) => btn.classList.remove("dd-open"));
  }
});


els.paymentMethods.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-payment]");
  if (!button) return;
  if (state.orderType === "staff_drink") return;
  const previousPayment = state.payment;
  state.payment = button.dataset.payment;
  els.paymentMethods.querySelectorAll("button").forEach((entry) => entry.classList.toggle("active", entry === button));
  if (state.payment !== previousPayment) {
    els.paidAmount.value = state.payment === "Tunai" ? "" : totals().grandTotal;
  }
  syncOrderTypeUi();
  updateChange();
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("#quickCashRow .quick-cash-btn");
  if (!button) return;
  const target = button.dataset.quickCash;
  const grandTotal = totals().grandTotal;
  if (target === "exact") {
    els.paidAmount.value = grandTotal;
  } else {
    els.paidAmount.value = Number(target);
  }
  updateChange();
});

els.orderTypeTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-order-type]");
  if (!button) return;
  if (button.dataset.orderType === "staff_drink" && staffDrinkItemCount() !== 1) {
    toast("Staff Drink hanya bisa dipilih untuk tepat 1 item.");
    return;
  }
  state.orderType = button.dataset.orderType || "normal";
  if (state.orderType === "staff_drink") {
    clearDiscountState();
  }
  renderCart();
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("#dineTakeTabs button[data-service-type]");
  if (!button) return;
  state.serviceType = button.dataset.serviceType || "dine_in";
  syncDineTakeUi();
});

els.discountVoucherSelect?.addEventListener("change", () => {
  const selected = els.discountVoucherSelect?.value || "";
  if (selected !== state.discountVoucherId) {
    state.discountType = "none";
    state.discountValue = 0;
    state.discountNote = "";
    state.discountVoucherId = "";
    state.pendingDiscountVoucherId = selected;
  }
  if (els.discountVoucherSelect) els.discountVoucherSelect.value = selected;
  renderDiscountVoucherControls();
  renderCart();
});

els.applyDiscountVoucher?.addEventListener("click", () => {
  const voucherId = els.discountVoucherSelect?.value || state.pendingDiscountVoucherId || "";
  if (!voucherId) {
    clearDiscountState();
    renderCart();
    return toast("Pilih voucher dulu.");
  }
  if (applyDiscountVoucher(voucherId)) toast("Voucher diterapkan.");
});

els.clearDiscountVoucher?.addEventListener("click", () => {
  clearDiscountState();
  renderCart();
});

els.orderChannels?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-channel]");
  if (!button) return;
  setOrderChannel(button.dataset.channel);
});

els.onlineShippingFee?.addEventListener("input", syncOnlineOrderFields);
els.closeInvoicePreview?.addEventListener("click", closeInvoicePreview);
els.invoicePreviewModal?.addEventListener("click", (event) => {
  if (event.target === els.invoicePreviewModal) closeInvoicePreview();
});
els.downloadInvoiceBtn?.addEventListener("click", () => downloadOnlineInvoice());
els.copyInvoiceCaptionBtn?.addEventListener("click", () => copyInvoiceCaption());
els.shareInvoiceBtn?.addEventListener("click", shareOnlineInvoice);

  els.orderStatusTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-order-status]");
  if (!button) return;
  state.orderStatus = button.dataset.orderStatus;
  els.orderStatusTabs.querySelectorAll("button[data-order-status]").forEach((entry) => entry.classList.toggle("active", entry === button));
  if (state.orderStatus === "paid") {
    const date = els.paidOrderDate?.value || dateKey();
    refreshAnalyticsPeriod({ month: date.slice(0, 7), range: "daily", silent: true }).then(() => renderOrders());
  } else {
    renderOrders();
  }
});

els.paidOrderCategoryTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-paid-order-category]");
  if (!button) return;
  state.paidOrderCategory = button.dataset.paidOrderCategory;
  renderOrders();
});

els.chartRangeTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-chart-range]");
  if (!button) return;
  state.chartRange = button.dataset.chartRange;
  els.chartRangeTabs.querySelectorAll("button[data-chart-range]").forEach((entry) => entry.classList.toggle("active", entry === button));
  renderAnalyticsControls();
  refreshAnalyticsPeriod({ range: state.chartRange, silent: true }).then((loaded) => {
    if (!loaded) renderAnalytics();
  });
});

els.discountVoucherForm?.addEventListener("submit", saveDiscountVoucher);

els.discountVoucherList?.addEventListener("click", (event) => {
  const toggleButton = event.target.closest("button[data-toggle-voucher]");
  const deleteButton = event.target.closest("button[data-delete-voucher]");
  if (toggleButton) {
    const id = toggleButton.dataset.toggleVoucher;
    mutateDiscountVoucher(id, (voucher) => ({ ...voucher, active: voucher.active === false, updatedAt: new Date().toISOString() }));
    return;
  }
  if (deleteButton) {
    const id = deleteButton.dataset.deleteVoucher;
    mutateDiscountVoucher(id, (_voucher, vouchers) => vouchers.filter((entry) => entry.id !== id));
  }
});

els.orderList?.addEventListener("click", (event) => {
  const payButton = event.target.closest("button[data-pay-draft]");
  const editButton = event.target.closest("button[data-edit-draft]");
  const deleteButton = event.target.closest("button[data-delete-draft]");
  const reprintButton = event.target.closest("button[data-reprint-order]");
  const deleteTransactionButton = event.target.closest("button[data-delete-transaction]");
  const editTransactionButton = event.target.closest("button[data-edit-transaction]");
  const completeKitchenButton = event.target.closest("button[data-complete-kitchen-order]");
  const printLabelButton = event.target.closest("button[data-print-label]");
  const onlineInvoiceButton = event.target.closest("button[data-online-invoice]");
  if (onlineInvoiceButton) {
    openInvoicePreview(onlineInvoiceButton.dataset.onlineInvoice);
    return;
  }
  if (payButton) {
    payDraftOrder(payButton.dataset.payDraft);
    return;
  }
  if (editButton) {
    editDraftOrder(editButton.dataset.editDraft);
    return;
  }
  if (deleteTransactionButton) {
    deletePaidTransaction(deleteTransactionButton.dataset.deleteTransaction);
    return;
  }
  if (editTransactionButton) {
    openTransactionEditModal(editTransactionButton.dataset.editTransaction);
    return;
  }
  if (completeKitchenButton) {
    completeKitchenOrder(completeKitchenButton.dataset.completeKitchenOrder);
    return;
  }
  if (reprintButton) {
    reprintOrder(reprintButton.dataset.reprintOrder, reprintButton.dataset.reprintKind);
    return;
  }
  if (printLabelButton) {
    const id = printLabelButton.dataset.printLabel;
    const kind = printLabelButton.dataset.printKind;
    const source = kind === "bill" ? getOrderDrafts() : getHistory();
    const transaction = source.find((entry) => entry.id === id);
    if (transaction) {
      if (!isLabelPrinterReady()) {
        toast("Printer Label belum tersambung.");
      } else {
        printCupLabels(transaction);
      }
    } else {
      toast("Data order tidak ditemukan.");
    }
    return;
  }
  if (deleteButton) {
    deleteDraftOrder(deleteButton.dataset.deleteDraft);
  }
});

els.orderList?.addEventListener("change", (event) => {
  const selectDraftCheckbox = event.target.closest("input[data-select-draft]");
  if (selectDraftCheckbox) {
    toggleDraftSelection(selectDraftCheckbox.dataset.selectDraft, selectDraftCheckbox.checked);
    return;
  }
  const paymentSelect = event.target.closest("select[data-edit-payment]");
  if (!paymentSelect) return;
  editPaidPayment(paymentSelect.dataset.editPayment, paymentSelect.value);
});

els.batchSelectAllBtn?.addEventListener("click", toggleSelectAllDrafts);
els.batchClearSelectionBtn?.addEventListener("click", clearDraftSelection);
els.openBatchPayModalBtn?.addEventListener("click", openBatchPayModal);
els.cancelBatchPayModal?.addEventListener("click", closeBatchPayModal);
els.closeBatchPayBtn?.addEventListener("click", closeBatchPayModal);
els.batchPayModal?.addEventListener("click", (event) => {
  if (event.target === els.batchPayModal) closeBatchPayModal();
});
els.batchPaymentMethods?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-batch-payment]");
  if (!button) return;
  state.batchPayment = button.dataset.batchPayment;
  syncBatchPaymentUi();
});
els.batchQuickCashRow?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-batch-quick-cash]");
  if (!button || !els.batchPaidAmount) return;
  const target = button.dataset.batchQuickCash;
  const { grandTotal } = batchPaymentTotals(getSelectedUnpaidDrafts());
  els.batchPaidAmount.value = target === "exact" ? grandTotal : Number(target);
  updateBatchChange();
});
els.batchPaidAmount?.addEventListener("input", updateBatchChange);
els.batchPayForm?.addEventListener("submit", submitBatchPayment);

els.pendingSyncList?.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-reprint-offline]");
  if (!button) return;
  const localId = button.dataset.reprintOffline;
  const transaction = (await getOfflineTransactions()).find((entry) => entry.localId === localId);
  if (!transaction) {
    toast("Transaksi offline tidak ditemukan.");
    return;
  }
  const printed = await printReceipt(transaction, isUnpaidTransaction(transaction) ? "bill" : "paid");
  await updateOfflineTransaction(localId, { printStatus: printed ? "PRINTED" : "PRINT_FAILED" }).catch(() => null);
  renderPendingSync();
});

els.manualSyncBtn?.addEventListener("click", () => recoverAndSyncAllLocalTransactions({ interactive: true }).catch(() => null));
els.manualSyncOrdersBtn?.addEventListener("click", () => recoverAndSyncAllLocalTransactions({ interactive: true }).catch(() => null));
els.recoverAllOfflineBtn?.addEventListener("click", () => recoverAndSyncAllLocalTransactions({ interactive: true }).catch(() => null));
els.loginEmergencyRecoverBtn?.addEventListener("click", () => recoverAndSyncAllLocalTransactions({ interactive: true }).catch(() => null));
els.closeShiftBtn?.addEventListener("click", closeActiveShift);
els.inputDailyCashBtn?.addEventListener("click", () => openDailyCashModal(selectedDailyDate()));
els.cancelDailyCash?.addEventListener("click", closeDailyCashModal);
els.dailyCashCancelBtn?.addEventListener("click", closeDailyCashModal);

els.dailyCashForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isOwner()) return toast("Kas Harian hanya dapat diinput Owner.");
  const amount = parseRupiah(els.dailyCashAmount.value);
  if (amount <= 0) {
    toast("Isi nominal kas harian untuk kembalian.");
    els.dailyCashAmount.focus();
    return;
  }
  const reportDateValue = els.dailyCashForm.dataset.reportDate || selectedDailyDate();
  saveDailyCashReport(reportDateValue, amount);
  closeDailyCashModal();
  renderHistory();
  if (navigator.onLine) {
    try {
      await syncSettingsToCloud({ force: true });
    } catch {
      toast("Kas tersimpan di perangkat dan akan disinkronkan saat online.");
    }
  }
  renderAnalytics();
  state.reportShareText = dailyReportText(dayTransactions(reportDateValue), reportDateValue);
  toast(`Kas Harian ${reportDateValue} tersimpan.`);
});
els.wifiSettingsForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isOwner()) {
    toast("Pengaturan WiFi hanya untuk Owner.");
    return;
  }
  const enabled = els.wifiReceiptEnabled.checked;
  const ssid = els.wifiName.value.trim();
  const password = els.wifiPassword.value;
  if (enabled && (!ssid || !password)) {
    toast("Isi nama dan password WiFi sebelum mengaktifkan QR.");
    return;
  }
  saveWifiReceiptSettings({ enabled, ssid, password });
  syncCheckoutWifiOption({ reset: true });
  
  // Set status edit selesai agar form menyembunyikan diri
  state.wifiEditing = false;
  renderWifiReceiptSettings();

  try {
    await syncSettingsToCloud({ force: true });
    toast(enabled ? "QR WiFi akan dicetak pada struk lunas." : "QR WiFi pada struk dinonaktifkan.");
  } catch {
    toast("Pengaturan WiFi tersimpan lokal dan akan disinkronkan saat online.");
  }
});

// Listener interaksi WiFi tamu tambahan
els.wifiReceiptEnabled?.addEventListener("change", () => {
  state.wifiEditing = true;
  toggleWifiFields();
});

els.btnEditWifi?.addEventListener("click", () => {
  state.wifiEditing = true;
  toggleWifiFields();
  els.wifiName.focus();
});

async function persistClosingChecklistChanges(successMessage) {
  renderClosingChecklistSettings();
  try {
    await syncSettingsToCloud({ force: true });
    if (successMessage) toast(successMessage);
  } catch {
    toast("Checklist tersimpan lokal dan akan disinkronkan saat online.");
  }
}

els.closingChecklistSettingsForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isOwner()) return toast("Pengaturan checklist hanya untuk Owner.");
  const label = String(els.closingChecklistLabelInput?.value || "").trim().slice(0, 140);
  const shift = normalizeClosingChecklistShift(els.closingChecklistShiftInput?.value);
  if (!label) {
    toast("Isi teks pengingat terlebih dahulu.");
    els.closingChecklistLabelInput?.focus();
    return;
  }
  const items = getClosingChecklistConfig();
  const editingId = state.editingClosingChecklistId;
  if (editingId) {
    const next = items.map((item) => (item.id === editingId ? { ...item, label, shift } : item));
    saveClosingChecklistConfig(next);
    resetClosingChecklistSettingsForm();
    await persistClosingChecklistChanges("Item checklist diperbarui.");
  } else {
    items.push({
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      shift,
      enabled: true,
    });
    saveClosingChecklistConfig(items);
    resetClosingChecklistSettingsForm();
    await persistClosingChecklistChanges("Item checklist ditambahkan.");
  }
});

els.closingChecklistCancelEditBtn?.addEventListener("click", () => {
  resetClosingChecklistSettingsForm();
});

els.closingChecklistSettingsList?.addEventListener("change", async (event) => {
  const checkbox = event.target.closest('input[data-checklist-action="toggle"]');
  if (!checkbox) return;
  if (!isOwner()) {
    renderClosingChecklistSettings();
    return toast("Pengaturan checklist hanya untuk Owner.");
  }
  const id = checkbox.dataset.checklistId;
  const items = getClosingChecklistConfig().map((item) =>
    item.id === id ? { ...item, enabled: checkbox.checked } : item,
  );
  saveClosingChecklistConfig(items);
  await persistClosingChecklistChanges(checkbox.checked ? "Item checklist diaktifkan." : "Item checklist dinonaktifkan.");
});

els.closingChecklistSettingsList?.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-checklist-action]");
  if (!button) return;
  if (!isOwner()) return toast("Pengaturan checklist hanya untuk Owner.");
  const action = button.dataset.checklistAction;
  const id = button.dataset.checklistId;
  const items = getClosingChecklistConfig();

  if (action === "edit") {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    state.editingClosingChecklistId = target.id;
    if (els.closingChecklistLabelInput) {
      els.closingChecklistLabelInput.value = target.label;
      els.closingChecklistLabelInput.focus();
    }
    if (els.closingChecklistShiftInput) {
      els.closingChecklistShiftInput.value = normalizeClosingChecklistShift(target.shift);
    }
    if (els.closingChecklistSubmitBtn) {
      els.closingChecklistSubmitBtn.textContent = "Simpan Perubahan";
    }
    els.closingChecklistCancelEditBtn?.classList.remove("hidden-field");
    return;
  }

  if (action === "delete") {
    const next = items.filter((item) => item.id !== id);
    saveClosingChecklistConfig(next);
    if (state.editingClosingChecklistId === id) {
      resetClosingChecklistSettingsForm();
    }
    await persistClosingChecklistChanges("Item checklist dihapus.");
  }
});

els.closingChecklistItems?.addEventListener("change", updateClosingChecklistModalProgress);
els.closeClosingChecklistBtn?.addEventListener("click", closeClosingChecklistModal);
els.cancelClosingChecklistBtn?.addEventListener("click", closeClosingChecklistModal);

els.closingChecklistModal?.addEventListener("click", (event) => {
  if (event.target === els.closingChecklistModal) {
    closeClosingChecklistModal();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && els.closingChecklistModal?.classList.contains("open")) {
    closeClosingChecklistModal();
  }
  if (event.key === "Escape" && els.batchPayModal?.classList.contains("open")) {
    closeBatchPayModal();
  }
});

els.skipClosingChecklistBtn?.addEventListener("click", () => {
  if (!isOwner()) return;
  const pending = state.pendingClosingChecklist;
  if (!pending) return closeClosingChecklistModal();
  saveClosingChecklistCompletion(pending.reportDateValue, pending.shift, {
    skippedByOwner: true,
    itemIds: [],
    items: [],
  });
  const callback = pending.onComplete;
  closeClosingChecklistModal();
  callback?.();
});

els.closingChecklistModalForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const pending = state.pendingClosingChecklist;
  if (!pending) return closeClosingChecklistModal();
  const checkboxes = [...(els.closingChecklistItems?.querySelectorAll('input[type="checkbox"]') || [])];
  if (!checkboxes.length || checkboxes.some((box) => !box.checked)) {
    toast("Centang semua poin checklist terlebih dahulu.");
    return;
  }
  saveClosingChecklistCompletion(pending.reportDateValue, pending.shift, {
    skippedByOwner: false,
    itemIds: pending.activeItems.map((item) => item.id),
    items: pending.activeItems.map((item) => item.label),
  });
  const callback = pending.onComplete;
  closeClosingChecklistModal();
  callback?.();
});
window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);
window.addEventListener("storage", (event) => {
  if (event.key === storageKeys.logoutSignal && event.newValue && isLoggedIn()) {
    logout({ remote: true });
  }
});

let menuSearchDebounceTimer = null;
els.menuSearch.addEventListener("input", (event) => {
  state.search = event.target.value;
  clearTimeout(menuSearchDebounceTimer);
  menuSearchDebounceTimer = setTimeout(() => {
    renderMenuGrid();
  }, 100);
});

els.resetFilter.addEventListener("click", () => {
  state.search = "";
  state.category = "Semua";
  els.menuSearch.value = "";
  renderAll();
});

els.clearCart.addEventListener("click", () => {
  if (state.cart.length > 0 && !window.confirm("Batalkan dan kosongkan seluruh pesanan di keranjang?")) return;
  clearActiveOrder();
});

els.clearCartPanel?.addEventListener("click", () => {
  if (state.cart.length > 0 && !window.confirm("Kosongkan keranjang belanja?")) return;
  clearActiveOrder();
});

// ── Live Rupiah Preview ────────────────────────────────────────────────────
// Menampilkan format Rp di bawah kolom angka saat sedang diketik.
function updateRupiahPreview(inputEl, previewId) {
  const preview = document.getElementById(previewId);
  if (!preview) return;
  const val = Number(inputEl.value);
  if (!inputEl.value || isNaN(val) || val === 0) {
    preview.textContent = "";
    return;
  }
  preview.textContent = money(val);
}

const rupiahPreviewPairs = [
  ["paidAmount",         "paidAmountPreview"],
  ["customOrderPrice",   "customOrderPricePreview"],
  ["dailyCashAmount",    "dailyCashAmountPreview"],
  ["menuPrice",          "menuPricePreview"],
  ["purchaseCost",       "purchaseCostPreview"],
  ["cfExpenseAmount",    "cfExpenseAmountPreview"],
];

rupiahPreviewPairs.forEach(([inputId, previewId]) => {
  const inputEl = document.getElementById(inputId);
  if (!inputEl) return;
  inputEl.addEventListener("input", () => updateRupiahPreview(inputEl, previewId));
  // Tampilkan preview saat form di-populate dari data tersimpan
  if (inputEl.value) updateRupiahPreview(inputEl, previewId);
});

els.paidAmount.addEventListener("input", updateChange);
els.checkoutBtn.addEventListener("click", checkout);
els.boothPackage.addEventListener("change", () => {
  if (hasPhotoboothCart()) upsertPendingBoothSession();
});
els.employeeAddForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isOwner()) {
    toast("Tambah crew hanya untuk Owner.");
    return;
  }
  const name = els.employeeNewName?.value.trim();
  if (!name) return;
  if (!navigator.onLine) {
    toast("Tambah crew membutuhkan koneksi internet agar tersimpan di Supabase.");
    return;
  }
  try {
    await addEmployeeInCloud(name);
  } catch {
    toast("Crew belum tersimpan. Coba lagi saat koneksi stabil.");
    return;
  }
  forgetDeletedEmployee(name);
  clearEmployeeLeaveStatus(name);
  saveEmployeeRoster([...getEmployeeRoster(), name], { dirty: true });
  localStorage.setItem(storageKeys.employee, name);
  const auth = readJson(storageKeys.auth, null);
  if (auth?.loggedIn) writeJson(storageKeys.auth, { ...auth, employee: name });
  if (els.employeeNewName) els.employeeNewName.value = "";
  await loadCloudData().catch(() => null);
  // Sync settings setelah loadCloudData agar settings.employees di Supabase
  // selalu mencerminkan roster terbaru (loadCloudData men-clear dirty flag)
  await syncSettingsToCloud({ force: true }).catch(() => null);
  renderEmployeeControls();
  toast(`${name} ditambahkan ke daftar crew.`);
});
els.employeeList?.addEventListener("click", (event) => {
  const leaveButton = event.target.closest("button[data-toggle-employee-leave]");
  const deleteButton = event.target.closest("button[data-delete-employee]");
  if (leaveButton) {
    if (!isOwner()) {
      toast("Status libur hanya untuk Owner.");
      return;
    }
    const name = decodeURIComponent(leaveButton.dataset.toggleEmployeeLeave);
    toggleEmployeeLeave(name);
    return;
  }
  if (deleteButton) {
    if (!isOwner()) {
      toast("Hapus role hanya untuk Owner.");
      return;
    }
    const name = decodeURIComponent(deleteButton.dataset.deleteEmployee);
    openEmployeeDeleteModal(name);
  }
});
els.employeeDeleteForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  confirmEmployeeDelete();
});
els.cancelEmployeeDelete?.addEventListener("click", closeEmployeeDeleteModal);
els.employeeDeleteCancelBtn?.addEventListener("click", closeEmployeeDeleteModal);
els.transactionEditCloseBtn?.addEventListener("click", closeTransactionEditModal);
els.transactionEditCancelBtn?.addEventListener("click", closeTransactionEditModal);
els.transactionEditForm?.addEventListener("submit", saveTransactionEdit);
els.transactionEditAddBtn?.addEventListener("click", addEditingMenuItem);
els.transactionEditItems?.addEventListener("click", (event) => {
  const decrease = event.target.closest("[data-edit-item-decrease]");
  const increase = event.target.closest("[data-edit-item-increase]");
  const remove = event.target.closest("[data-edit-item-remove]");
  if (decrease) {
    changeEditingItem(Number(decrease.dataset.editItemDecrease), -1);
    return;
  }
  if (increase) {
    changeEditingItem(Number(increase.dataset.editItemIncrease), 1);
    return;
  }
  if (remove) {
    const index = Number(remove.dataset.editItemRemove);
    state.editingTransactionItems.splice(index, 1);
    renderTransactionEditModal();
  }
});
els.transactionEditPayment?.addEventListener("change", renderTransactionEditModal);
els.logoutBtn.addEventListener("click", logout);
document.querySelector("#checkinDismissBtn")?.addEventListener("click", dismissCheckinScreen);
els.testLogoPrint?.addEventListener("click", testLogoPrint);
els.openCashDrawerBtn?.addEventListener("click", openCashDrawer);
els.connectLabelPrinter?.addEventListener("click", connectLabelPrinter);
els.testLabelPrint?.addEventListener("click", testLabelPrint);
els.printerTabKasir?.addEventListener("click", () => switchPrinterTab("kasir"));
els.printerTabLabel?.addEventListener("click", () => switchPrinterTab("label"));

els.printerPaperSize?.addEventListener("change", () => {
  localStorage.setItem("kasir-migi-printer-paper-size", els.printerPaperSize.value);
});
els.printerCashDrawerMode?.addEventListener("change", () => {
  localStorage.setItem("kasir-migi-printer-cash-drawer", els.printerCashDrawerMode.value);
});

function openLabelSettingsModal() {
  const modal = els.labelSettingsModal;
  if (!modal) return;
  const orderCard = modal.querySelector(".order-card");
  if (orderCard) orderCard.scrollTop = 0;

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  initDraggableRows();
  updateLabelPreview();
  requestAnimationFrame(() => {
    updateLabelPreview();
    setTimeout(updateLabelPreview, 80);
    if (orderCard) orderCard.scrollTop = 0;
  });

  // Pull settings cloud terbaru secara non-blocking di background supaya modal langsung terbuka instan
  if (navigator.onLine && isOwner()) {
    pullSettingsFromSupabase({ render: false })
      .then((pulled) => {
        if (pulled && modal.classList.contains("open")) {
          initPrinterSettings();
          updateLabelPreview();
        }
      })
      .catch(() => null);
  }
}
function closeLabelSettingsModal() {
  const modal = els.labelSettingsModal;
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

els.openLabelSettingsBtn?.addEventListener("click", openLabelSettingsModal);
els.closeLabelSettingsBtn?.addEventListener("click", closeLabelSettingsModal);
els.saveLabelSettingsBtn?.addEventListener("click", async () => {
  saveLabelPrinterSettingsFromUI();
  const synced = await syncSettingsToCloud({ force: true }).catch(() => false);
  closeLabelSettingsModal();
  toast(synced ? "Tata letak stiker tersimpan dan tersinkron ke semua perangkat." : "Tata letak stiker tersimpan lokal; sync cloud akan dicoba lagi.");
});


els.labelPrinterPrintEngine?.addEventListener("change", saveLabelPrinterSettingsFromUI);
els.labelPrinterPaperSize?.addEventListener("change", saveLabelPrinterSettingsFromUI);
els.labelPrinterFeedMethod?.addEventListener("change", saveLabelPrinterSettingsFromUI);
els.labelPrinterPitch?.addEventListener("input", saveLabelPrinterSettingsFromUI);
els.labelPrinterDelay?.addEventListener("input", saveLabelPrinterSettingsFromUI);
els.labelStickerOffsetX?.addEventListener("input", saveLabelPrinterSettingsFromUI);

const bindSettingListeners = (key) => {
  els[`label${key}Enabled`]?.addEventListener("change", saveLabelPrinterSettingsFromUI);
  els[`label${key}Bold`]?.addEventListener("change", saveLabelPrinterSettingsFromUI);
  els[`label${key}FontSize`]?.addEventListener("input", saveLabelPrinterSettingsFromUI);
};
  ["DrinkName", "Notes", "OrderCode", "Customer", "Counter", "CustomText"].forEach(bindSettingListeners);
els.labelCustomTextValue?.addEventListener("input", saveLabelPrinterSettingsFromUI);
els.labelBarcodeEnabled?.addEventListener("change", saveLabelPrinterSettingsFromUI);
els.labelLogoEnabled?.addEventListener("change", saveLabelPrinterSettingsFromUI);
els.labelCustomImageEnabled?.addEventListener("change", saveLabelPrinterSettingsFromUI);
els.labelCustomImageFile?.addEventListener("change", handleLabelCustomImageUpload);
els.removeLabelCustomImage?.addEventListener("click", removeLabelCustomImage);
els.labelServiceTypeEnabled?.addEventListener("change", saveLabelPrinterSettingsFromUI);
els.labelServiceTypeFontSize?.addEventListener("input", saveLabelPrinterSettingsFromUI);
els.labelDrinkNameHeight?.addEventListener("input", () => {
  const height = Math.max(20, Math.min(100, Number(els.labelDrinkNameHeight.value || 48)));
  if (els.labelDrinkNameHeightVal) els.labelDrinkNameHeightVal.textContent = String(height);
  if (els.labelPreviewDrinkName) {
    els.labelPreviewDrinkName.style.height = `${height}px`;
    els.labelPreviewDrinkName.style.maxHeight = `${height}px`;
  }
  saveLabelPrinterSettingsFromUI();
});

window.addEventListener("resize", () => {
  const viewSettings = document.getElementById("view-settings");
  const modalOpen = els.labelSettingsModal?.classList.contains("open");
  if (modalOpen || (viewSettings && viewSettings.classList.contains("active"))) {
    updateLabelPreview();
  }
});

els.billOrderBtn.addEventListener("click", printBill);
els.copyDailyReport?.addEventListener("click", copyDailyReport);
els.shareDailyReport?.addEventListener("click", shareDailyReportToWhatsApp);
els.downloadDailyPdf?.addEventListener("click", downloadDailyReportPdf);

els.menuForm.addEventListener("submit", saveMenu);
els.purchaseForm?.addEventListener("submit", savePurchase);
els.syncTodayStockBtn?.addEventListener("click", () => {
  if (!window.confirm("Sinkronkan stok dari transaksi hari ini yang belum pernah dipotong stoknya?")) return;
  syncTodayStockFromSales();
});
els.priceListToggle?.addEventListener("click", () => {
  const isOpen = els.priceListToggle.getAttribute("aria-expanded") === "true";
  setPriceListOpen(!isOpen);
});
els.stockAvailabilityList?.addEventListener("click", (event) => {
  const stockCard = event.target.closest("[data-edit-active-stock]");
  if (!stockCard) return;
  openStockEditModal(stockCard.dataset.editActiveStock);
});
els.stockAvailabilityList?.addEventListener("keydown", (event) => {
  if (!["Enter", " "].includes(event.key)) return;
  const stockCard = event.target.closest("[data-edit-active-stock]");
  if (!stockCard) return;
  event.preventDefault();
  openStockEditModal(stockCard.dataset.editActiveStock);
});
els.stockEditSlider?.addEventListener("input", () => syncStockEditControls("slider"));
els.stockEditInput?.addEventListener("input", () => syncStockEditControls("input"));
els.stockEditForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!isOwner()) {
    toast("Edit stock aktif hanya untuk Owner.");
    return;
  }
  const id = els.stockEditForm.dataset.stockId;
  const inventory = getInventory();
  const record = inventory[id];
  const nextStock = Number(els.stockEditInput?.value || 0);
  if (!record || !Number.isFinite(nextStock) || nextStock < 0) {
    toast("Stock aktif tidak valid.");
    return;
  }
  inventory[id] = {
    ...record,
    stock: nextStock,
    updatedAt: new Date().toISOString(),
  };
  saveLocalInventoryChange(inventory);
  closeStockEditModal();
  renderInventory();
  syncInventoryToCloud().catch(() => null);
  toast(`Stock aktif ${record.name} diperbarui.`);
});
els.cancelStockEdit?.addEventListener("click", closeStockEditModal);
els.stockEditCancelBtn?.addEventListener("click", closeStockEditModal);

// ── Arus Kas: form pengeluaran ──────────────────────────────────────────────
els.cashflowExpenseForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!isOwner()) {
    toast("Arus Kas hanya untuk Owner.");
    return;
  }
  const rawNoteValue = els.cfExpenseNote?.value?.trim();
  const amount = parseRupiah(els.cfExpenseAmount?.value);
  const category = els.cfExpenseCategory?.value;
  if (!rawNoteValue || !amount) {
    toast("Keterangan dan harga total wajib diisi.");
    return;
  }
  let note = rawNoteValue;
  const payload = {
    id: `EXP-${Date.now().toString(36).toUpperCase()}`,
    note,
    amount,
    category,
    createdAt: new Date().toISOString(),
  };

  if (category === "Bahan Baku") {
    const inventory = getInventory();
    const ingredientId = rawNoteValue;
    const ingredient = inventory[ingredientId];
    const qty = Number(els.cfExpenseQty?.value || 0);
    const unit = els.cfExpenseUnit?.value || ingredient?.unit || "gram";
    if (!ingredient || !ingredient.name || !unit || !Number.isFinite(qty) || qty <= 0) {
      toast("Pilih bahan dari Daftar Harga, lalu isi jumlah dan harga total.");
      return;
    }
    note = `Beli ${ingredient.name}`;
    payload.note = note;
    payload.ingredientId = ingredientId;
    payload.qty = qty;
    payload.unit = unit;
    inventory[ingredientId] = {
      ...ingredient,
      name: ingredient.name,
      category: ingredientCategory(ingredient),
      unit,
      stock: Number(ingredient.stock || 0) + qty,
      buyPrice: amount / qty,
      updatedAt: payload.createdAt,
    };
    saveLocalInventoryChange(inventory);
  }

  saveCashflowExpense({
    ...payload,
  });
  els.cfExpenseAmount.value = "";
  if (els.cfExpenseNote.tagName === "INPUT") els.cfExpenseNote.value = "";
  if (els.cfExpenseQty) els.cfExpenseQty.value = "";
  if (els.cfExpenseUnit) els.cfExpenseUnit.value = "gram";
  syncCfExpenseNoteField();
  renderInventory();
  renderCashflow();
  syncCashflowToCloud().catch(() => null);
  if (category === "Bahan Baku") syncInventoryToCloud().catch(() => null);
  toast("Pengeluaran dicatat.");
});

els.cfExpenseCategory?.addEventListener("change", syncCfExpenseNoteField);
els.cashflowExpenseForm?.addEventListener("change", (event) => {
  if (event.target.id !== "cfExpenseNote") return;
  if (els.cfExpenseCategory?.value !== "Bahan Baku") return;
  const ingredient = getInventory()[els.cfExpenseNote.value];
  if (els.cfExpenseUnit) els.cfExpenseUnit.value = ingredient?.unit || "gram";
});



els.cfFilterTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-cf-filter]");
  if (!button) return;
  els.cfFilterTabs.querySelectorAll("button").forEach((entry) => entry.classList.toggle("active", entry === button));
  renderCashflow();
});

els.cashflowPeriodTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-cashflow-period]");
  if (!button) return;
  els.cashflowPeriodTabs.querySelectorAll("button").forEach((entry) => entry.classList.toggle("active", entry === button));
  refreshCashflowSalesForSelection({ silent: true }).then((loaded) => {
    if (!loaded) renderCashflow();
  });
});

els.cashflowMonth?.addEventListener("change", () => {
  refreshCashflowSalesForSelection({ silent: true }).then((loaded) => {
    if (!loaded) renderCashflow();
  });
});
els.cashflowDate?.addEventListener("change", () => {
  refreshCashflowSalesForSelection({ silent: true }).then((loaded) => {
    if (!loaded) renderCashflow();
  });
});

els.cashflowList?.addEventListener("click", (event) => {
  const deleteBtn = event.target.closest("button[data-delete-expense]");
  if (!deleteBtn) return;
  if (!isOwner()) {
    toast("Arus Kas hanya untuk Owner.");
    return;
  }
  const id = deleteBtn.dataset.deleteExpense;
  const expense = getCashflowExpenses().find((entry) => entry.id === id);
  const label = expense?.note || "pengeluaran ini";
  if (!window.confirm(`Hapus "${label}"?`)) return;
  const expenses = getCashflowExpenses().filter((entry) => entry.id !== id);
  writeJson(storageKeys.cashflowExpenses, expenses);
  renderCashflow();
  deleteCashflowInCloud(id).catch(() => syncCashflowToCloud().catch(() => null));
  toast("Pengeluaran dihapus.");
});

// ── Cashflow search ──────────────────────────────────────────────────────────
els.cashflowSearch?.addEventListener("input", () => renderCashflow());

// ── Bahan Baku: edit & delete stock ────────────────────────────────────────
els.stockTable?.addEventListener("click", (event) => {
  const editBtn = event.target.closest("button[data-edit-stock]");
  const deleteBtn = event.target.closest("button[data-delete-stock]");

  if (editBtn) {
    if (!isOwner()) {
      toast("Edit bahan baku hanya untuk Owner.");
      return;
    }
    const id = editBtn.dataset.editStock;
    const inventory = getInventory();
    const record = inventory[id];
    if (!record) return;
    els.purchaseMenuId.value = record.name;
    if (els.ingredientCategory) els.ingredientCategory.value = ingredientCategory(record);
    renderIngredientCategoryOptions(ingredientCategory(record));
    els.purchaseQty.value = 1;
    els.ingredientUnit.value = record.unit || "gram";
    els.purchaseCost.value = record.buyPrice ? record.buyPrice : "";
    els.purchaseForm.dataset.editingStockId = id;
    els.purchaseForm.querySelector("button[type=submit]").textContent = `Update Bahan: ${record.name}`;
    els.purchaseForm.scrollIntoView({ behavior: "smooth", block: "start" });
    toast(`Edit ${record.name}: ubah nama, satuan, dan harga per unit.`);
    return;
  }

  if (deleteBtn) {
    if (!isOwner()) {
      toast("Hapus bahan baku hanya untuk Owner.");
      return;
    }
    const id = deleteBtn.dataset.deleteStock;
    const inventory = getInventory();
    if (!inventory[id]) return;
    const name = inventory[id].name;
    if (!window.confirm(`Hapus bahan "${name}" dari daftar? Data stok dan harganya akan hilang.`)) return;
    delete inventory[id];
    saveLocalInventoryChange(inventory);
    renderInventory();
    renderCashflow();
    syncCfExpenseNoteField();
    deleteInventoryInCloud(id).catch(() => syncInventoryToCloud().catch(() => null));
    toast(`Bahan "${name}" dihapus dari stok.`);
  }
});
els.addRecipeIngredient?.addEventListener("click", (event) => {
  event.preventDefault();
  if (!els.recipeIngredientRows) return;
  const rows = recipeDraftRows();
  rows.push({ ingredientId: "", qty: "" });
  renderRecipeRowsFromRows(rows);
  els.recipeIngredientRows.querySelector(".recipe-ingredient-row:last-child .recipe-ingredient-select")?.focus();
});
els.recipeIngredientRows?.addEventListener("change", (event) => {
  if (event.target.closest(".recipe-ingredient-select")) updateRecipeRowUnits();
});
els.recipeIngredientRows?.addEventListener("click", (event) => {
  const button = event.target.closest(".recipe-remove-button");
  if (!button) return;
  const rows = els.recipeIngredientRows.querySelectorAll(".recipe-ingredient-row");
  if (rows.length <= 1) {
    const row = button.closest(".recipe-ingredient-row");
    row.querySelector(".recipe-ingredient-select").value = "";
    row.querySelector(".recipe-qty-input").value = "";
    updateRecipeRowUnits();
    return;
  }
  button.closest(".recipe-ingredient-row")?.remove();
});
els.cancelMenuEdit.addEventListener("click", resetMenuForm);
els.menuCategorySelect.addEventListener("change", syncMenuCategoryField);
els.menuCategoryCustom.addEventListener("input", syncMenuCategoryField);
els.menuImageFile?.addEventListener("change", readMenuImageFile);

// Tombol export sementara untuk recovery menu dari device yang masih punya data
document.querySelector("#exportMenuBtn")?.addEventListener("click", () => {
  const data = localStorage.getItem(storageKeys.menu) || "[]";
  const count = JSON.parse(data).length;
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "menu-backup-" + new Date().toISOString().slice(0,10) + ".json";
  a.click();
  URL.revokeObjectURL(url);
  toast(`✅ ${count} menu diekspor sebagai file JSON.`);
});

els.menuEditCategoryTabs?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-menu-edit-category]");
  if (!button) return;
  state.menuEditCategory = button.dataset.menuEditCategory;
  renderMenuTable();
});
els.menuEditSearch?.addEventListener("input", (event) => {
  state.menuEditSearch = event.target.value;
  renderMenuTable();
});
els.menuTable.addEventListener("click", async (event) => {
  const editButton = event.target.closest("button[data-edit-menu]");
  const deleteButton = event.target.closest("button[data-delete-menu]");
  const toggleButton = event.target.closest("button[data-toggle-active-menu]");
  const menu = getMenu();

  if (toggleButton) {
    const item = menu.find((entry) => entry.id === toggleButton.dataset.toggleActiveMenu);
    if (!item) return;
    item.active = item.active === false ? true : false;
    writeMenu(menu);
    markSettingsDirty();
    renderAll();
    try {
      const synced = await persistMenuSettings();
      toast(
        synced
          ? `Menu "${item.name}" ${item.active ? "diaktifkan" : "dinonaktifkan"} dan tersinkron.`
          : `Menu "${item.name}" ${item.active ? "diaktifkan" : "dinonaktifkan"} lokal.`,
      );
    } catch {
      toast(`Menu "${item.name}" diubah lokal, tapi sync cloud belum berhasil.`);
    }
    return;
  }

    if (editButton) {
      const item = menu.find((entry) => entry.id === editButton.dataset.editMenu);
      if (!item) return;
      els.menuId.value = item.id;
      els.menuName.value = item.name;
      els.menuCategory.value = item.category;
      renderMenuCategoryOptions(item.category);
      els.menuPrice.value = item.price;
      setMenuImagePreview(item.image || "");
      if (els.menuPrintLabel) {
        els.menuPrintLabel.checked = item.printLabel !== false;
      }
      if (els.menuActive) {
        els.menuActive.checked = item.active !== false;
      }
      renderRecipeRows(item.id);
      els.menuForm.scrollIntoView({ behavior: "smooth", block: "start" });
    }

  if (deleteButton) {
    const item = menu.find((entry) => entry.id === deleteButton.dataset.deleteMenu);
    if (!item) return;
    if (!window.confirm(`Hapus menu "${item.name}"? Resepnya juga akan ikut terhapus.`)) return;
    const recipes = getRecipes();
    delete recipes[deleteButton.dataset.deleteMenu];
    saveRecipes(recipes);
    writeMenu(menu.filter((entry) => entry.id !== deleteButton.dataset.deleteMenu));
    markSettingsDirty();
    renderAll();
    try {
      const synced = await persistMenuSettings();
      toast(synced ? "Menu dihapus dan tersinkron." : "Menu dihapus lokal.");
    } catch {
      toast("Menu dihapus lokal, tapi sync cloud belum berhasil.");
    }
  }
});

els.analyticsMonth.addEventListener("change", () => {
  if (els.analyticsYear) els.analyticsYear.value = els.analyticsMonth.value.slice(0, 4);
  refreshAnalyticsPeriod({ range: "daily", silent: true }).then((loaded) => {
    if (!loaded) {
      renderAnalytics();
      renderHistory();
    }
  });
});
els.analyticsDate?.addEventListener("change", () => {
  const month = els.analyticsDate.value.slice(0, 7);
  if (month && els.analyticsMonth.value !== month) els.analyticsMonth.value = month;
  if (els.analyticsYear && month) els.analyticsYear.value = month.slice(0, 4);
  if (els.paidOrderDate) els.paidOrderDate.value = els.analyticsDate.value || dateKey();
  refreshAnalyticsPeriod({ month, range: "daily", silent: true }).then((loaded) => {
    if (!loaded) renderHistory();
    renderOrders();
  });
});
els.analyticsYear?.addEventListener("change", () => {
  const year = selectedAnalyticsYear();
  if (els.analyticsMonth) els.analyticsMonth.value = `${year}-01`;
  refreshAnalyticsPeriod({ range: state.chartRange, silent: true }).then((loaded) => {
    if (!loaded) renderAnalytics();
  });
});
els.paidOrderDate?.addEventListener("change", () => {
  const date = els.paidOrderDate.value || dateKey();
  refreshAnalyticsPeriod({ month: date.slice(0, 7), range: "daily", silent: true }).then(() => renderOrders());
});
els.startCamera?.addEventListener("click", startCamera);
els.capturePhoto?.addEventListener("click", capturePhoto);
els.resetBooth?.addEventListener("click", resetBooth);
els.downloadBooth?.addEventListener("click", downloadBooth);
els.boothCustomer?.addEventListener("input", drawBoothCanvas);
els.boothSessionPackage?.addEventListener("change", drawBoothCanvas);
els.loginForm.addEventListener("submit", login);
els.toggleLoginPassword?.addEventListener("click", () => {
  const isHidden = els.loginPassword.type === "password";
  els.loginPassword.type = isHidden ? "text" : "password";
  els.toggleLoginPasswordIcon.className = isHidden ? "ph ph-eye-slash" : "ph ph-eye";
  els.toggleLoginPassword.setAttribute("aria-label", isHidden ? "Sembunyikan password" : "Tampilkan password");
});
els.toggleWifiPassword?.addEventListener("click", () => {
  const isHidden = els.wifiPassword.type === "password";
  els.wifiPassword.type = isHidden ? "text" : "password";
  els.toggleWifiPasswordIcon.className = isHidden ? "ph ph-eye-slash" : "ph ph-eye";
  els.toggleWifiPassword.setAttribute("aria-label", isHidden ? "Sembunyikan password" : "Tampilkan password");
});
els.loginDutyRole?.addEventListener("change", renderEmployeeControls);
// loginShift adalah readonly — tidak perlu event listener change
els.roleAddForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isOwner()) {
    toast("Tambah role hanya untuk Owner.");
    return;
  }
  const newRoleName = els.roleNewName?.value.trim();
  if (!newRoleName) return;
  const newRole = newRoleName.toLowerCase();
  
  const roles = getEmployeeRoles();
  if (roles.includes(newRole)) {
    toast(`Role "${newRoleName}" sudah terdaftar.`);
    return;
  }
  
  saveEmployeeRoles([...roles, newRole]);
  if (els.roleNewName) els.roleNewName.value = "";
  renderEmployeeRolesControls();
  renderEmployeeControls();
  toast(`Role "${newRoleName}" berhasil ditambahkan.`);
  
  if (navigator.onLine) {
    await syncSettingsToCloud({ force: true }).catch(() => null);
  }
});

els.roleList?.addEventListener("click", async (event) => {
  const deleteBtn = event.target.closest("button[data-delete-role]");
  if (!deleteBtn) return;
  if (!isOwner()) {
    toast("Hapus role hanya untuk Owner.");
    return;
  }
  const roleToDelete = decodeURIComponent(deleteBtn.dataset.deleteRole);
  if (roleToDelete === "karyawan" || roleToDelete === "helper") {
    toast("Role default tidak dapat dihapus.");
    return;
  }
  
  const roles = getEmployeeRoles();
  const nextRoles = roles.filter((r) => r !== roleToDelete);
  saveEmployeeRoles(nextRoles);
  renderEmployeeRolesControls();
  renderEmployeeControls();
  toast(`Role "${roleToDelete.charAt(0).toUpperCase() + roleToDelete.slice(1)}" berhasil dihapus.`);
  
  if (navigator.onLine) {
    await syncSettingsToCloud({ force: true }).catch(() => null);
  }
});
els.orderForm.addEventListener("submit", startOrder);
els.cancelOrderModal.addEventListener("click", closeOrderModal);

els.analyticsMonth.value = monthKey();
if (els.analyticsDate) els.analyticsDate.value = dateKey();
if (els.analyticsYear) els.analyticsYear.value = String(new Date().getFullYear());
if (els.paidOrderDate) els.paidOrderDate.value = dateKey();
if (els.cashflowMonth) els.cashflowMonth.value = monthKey();
if (els.cashflowDate) els.cashflowDate.value = dateKey();
if (state.payment === "Kartu") state.payment = "Tunai";
syncCfExpenseNoteField();
renderAnalyticsControls();
registerServiceWorker();
initPrinterSettings();
initAuth();
updateClock();
setInterval(updateClock, 1000);
setInterval(() => {
  if (document.visibilityState === "visible") updateDevicePresence().catch(() => null);
}, 60000);
setInterval(() => {
  if (document.visibilityState === "visible") refreshActiveCashierPresence().catch(() => null);
}, 60000);
setInterval(() => {
  if (document.visibilityState === "visible") checkRemoteLogout().catch(() => null);
}, 15000);
// ─── [A] Server-Sent Events (SSE) — Realtime Push ───────────────────────────
// Saat ada order baru/update dari device lain, server push event langsung ke sini
// Lebih simpel dari WebSocket, auto-reconnect sudah built-in di browser
// Fallback ke polling jika SSE tidak tersedia / server tidak support
// ─────────────────────────────────────────────────────────────────────────────
let _realtimeSse = null;
let _realtimeSseReady = false;

async function _realtimeOnOrderChange() {
  if (!isLoggedIn() || !navigator.onLine || _realtimePulling) return;
  _realtimePulling = true;
  try {
    await syncPendingTransactions({ pull: false }).catch(() => null);
    const txPull = await pullTransactionsFromSupabase({ render: false, limit: 50 });
    renderPendingSync();
    if (txPull?.changed) {
      renderHistory();
      renderOrders();
      if (document.querySelector("#view-cashflow")?.classList.contains("active")) {
        renderCashflow();
        refreshActiveCashflowSales();
      }
    }
  } catch {
    // silent
  } finally {
    _realtimePulling = false;
  }
}

function _connectRealtimeSse() {
  const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  if (isLocal || !navigator.onLine || !isLoggedIn()) return;
  // Sudah terhubung & ready — skip
  if (_realtimeSse && _realtimeSseReady) return;
  // Tutup koneksi lama jika ada
  if (_realtimeSse) { _realtimeSse.close(); _realtimeSse = null; }

  try {
    const sse = new EventSource("/api/events");
    _realtimeSse = sse;

    sse.onopen = () => { _realtimeSseReady = true; };

    sse.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg?.type === "order_change") _realtimeOnOrderChange();
      } catch {
        // abaikan pesan non-JSON
      }
    };

    sse.onerror = () => {
      _realtimeSseReady = false;
      // EventSource auto-reconnect sendiri — tidak perlu manual
    };
  } catch {
    // Browser tidak support EventSource — fallback ke polling saja
  }
}

function _disconnectRealtimeSse() {
  if (_realtimeSse) {
    _realtimeSse.close();
    _realtimeSse = null;
  }
  _realtimeSseReady = false;
}

// Connect saat user login
document.addEventListener("kasirmigi:loggedin", () => { setTimeout(_connectRealtimeSse, 500); });
// Disconnect saat logout
document.addEventListener("kasirmigi:loggedout", _disconnectRealtimeSse);
// Reconnect saat kembali online
window.addEventListener("online", () => { if (isLoggedIn() && !_realtimeSseReady) _connectRealtimeSse(); });
// Reconnect saat tab aktif kembali
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && isLoggedIn()) _connectRealtimeSse();
});

// Inisialisasi awal jika sudah login sebelum skrip ini jalan
if (isLoggedIn()) setTimeout(_connectRealtimeSse, 800);

// ─── [B] Adaptive Realtime Polling (fallback jika SSE tidak tersedia) ────────
// Saat SSE aktif: polling hemat ke 30 detik (hanya safety net)
// Saat SSE mati + tab aktif + user aktif: pull tiap 3 detik
// Saat tab tersembunyi / user idle > 5 menit: hemat ke 60 detik
// Guard _realtimePulling mencegah request overlap jika koneksi lambat
let _realtimePulling = false;
let _lastInteractionAt = Date.now();

["click", "keydown", "touchstart", "scroll"].forEach((ev) =>
  document.addEventListener(ev, () => { _lastInteractionAt = Date.now(); }, { passive: true })
);

function scheduleRealtimePoll() {
  const isVisible = document.visibilityState === "visible";
  const isIdle = Date.now() - _lastInteractionAt > 5 * 60 * 1000; // idle > 5 menit
  const sseActive = _realtimeSseReady;
  // SSE aktif → polling hemat 30 detik sebagai safety net
  // SSE mati + aktif → poll tiap 3 detik
  const interval = (!isVisible || isIdle) ? 60000 : sseActive ? 30000 : 3000;

  setTimeout(async () => {
    if (document.visibilityState === "visible" && navigator.onLine && isLoggedIn() && !_realtimePulling) {
      _realtimePulling = true;
      try {
        await syncPendingTransactions({ pull: false }).catch(() => null);
        const txPull = await pullTransactionsFromSupabase({ render: false, limit: 50 });
        const cfPull = await pullCashflowFromSupabase({ render: false }).catch(() => null);
        renderPendingSync();
        if (txPull?.changed || cfPull?.changed) {
          renderHistory();
          renderOrders();
          if (document.querySelector("#view-cashflow")?.classList.contains("active")) {
            renderCashflow();
            refreshActiveCashflowSales();
          }
        }
      } catch {
        // silent fail — tidak spam error
      } finally {
        _realtimePulling = false;
      }
    }
    scheduleRealtimePoll(); // rekursif — interval otomatis menyesuaikan kondisi
  }, interval);
}

scheduleRealtimePoll();
// ─────────────────────────────────────────────────────────────────────────────
setInterval(() => {
  if (document.visibilityState === "visible" && navigator.onLine && isLoggedIn()) {
    // Sync stok bahan baku setiap 15 detik (dipercepat dari 30 detik)
    const isStockActive = document.querySelector("#view-stock")?.classList.contains("active");
    pullInventoryFromSupabase({ render: isStockActive }).catch(() => null);
  }
}, 15000);
setInterval(() => {
  if (document.visibilityState === "visible" && navigator.onLine && isLoggedIn()) {
    // Sync karyawan & menu setiap 5 menit agar semua device selalu up-to-date
    pullSettingsFromSupabase({ render: false })
      .then(() => {
        renderEmployeeControls();
        renderCategories();
        renderMenuGrid();
        renderMenuTable();
      })
      .catch(() => null);
  }
}, 300000);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    refreshOnlineData({ render: false }).catch(() => null);
    checkRemoteLogout().catch(() => null);
    if (document.querySelector("#view-cashflow")?.classList.contains("active")) refreshActiveCashflowSales();
  }
});
document.querySelector("#staffRangeBtn")?.addEventListener("click", renderStaffSummary);
document.querySelector("#refreshDevicesBtn")?.addEventListener("click", renderDeviceMonitor);
document.querySelector("#activeDevicesContainer")?.addEventListener("click", (event) => {
  const forceLogoutBtn = event.target.closest("button[data-force-logout]");
  if (forceLogoutBtn) {
    forceLogoutDeviceAction(forceLogoutBtn.dataset.forceLogout);
  }
});
document.querySelector("#staffTodayTable")?.addEventListener("click", (event) => {
  const resetBtn = event.target.closest("button[data-reset-crew]");
  if (resetBtn && isOwner()) {
    const crewName = resetBtn.dataset.resetCrew;
    if (confirm(`Reset kehadiran "${crewName}" hari ini?\n\nData kehadiran hari ini akan dihapus. Crew perlu absen ulang untuk masuk shift.`)) {
      resetCrewAttendance(crewName);
      toast(`Kehadiran ${crewName} berhasil direset.`);
    }
  }
});
document.addEventListener("click", (event) => {
  const presetBtn = event.target.closest(".staff-preset-btn");
  if (presetBtn) {
    applyStaffPresetRange(presetBtn.dataset.rangePreset);
  }
});
// ─── Keyboard shortcuts POS ──────────────────────────────────────────────────
// F2  → buka modal checkout (shortcut standar di sistem POS)
// Esc → tutup modal aktif (order modal / custom order / stock edit)
// Shortcuts diabaikan saat focus ada di input/textarea/select
document.addEventListener("keydown", (event) => {
  const tag = document.activeElement?.tagName?.toLowerCase();
  const inInput = tag === "input" || tag === "textarea" || tag === "select"
    || document.activeElement?.isContentEditable;
  if (inInput) return;

  if (event.key === "F2") {
    event.preventDefault();
    // Buka modal checkout hanya saat di POS view dan ada item di keranjang
    if (state.activeView === "pos" && state.cart.length > 0 && !state.orderProcessing) {
      openOrderModal();
    }
    return;
  }

  if (event.key === "Escape") {
    // Tutup modal yang sedang terbuka, prioritas dari paling atas ke paling bawah
    if (els.invoicePreviewModal?.classList.contains("open")) {
      closeInvoicePreview();
    } else if (els.orderModal?.classList.contains("open")) {
      closeOrderModal();
    } else if (els.customOrderModal?.classList.contains("open")) {
      closeCustomOrderModal();
    } else if (els.stockEditModal?.classList.contains("open")) {
      els.stockEditCancelBtn?.click();
    }
  }
});

restoreActiveView();
applyAccessControls();
updateAutoBestSellers();
renderAll();
updateConnectionStatus();
if (isLoggedIn()) {
  syncCloudData();
} else if (navigator.onLine) {
  pullTransactionsFromSupabase({ render: true }).catch(() => null);
}
if (navigator.onLine) pullSettingsFromSupabase({ render: true }).catch(() => null);
if (navigator.onLine) pullInventoryFromSupabase({ render: true }).catch(() => null);
if (navigator.onLine) refreshActiveCashierPresence().catch(() => null);
if (navigator.onLine) checkRemoteLogout().catch(() => null);

// ================================================================
//  MARKETING TOOLS
// ================================================================

(function initMarketingTools() {

  // ── Google Trends ─────────────────────────────────────────────

  const trendsFrame     = document.getElementById("marketingTrendsFrame");
  const keywordInput    = document.getElementById("marketingKeyword");
  const trendsSearchBtn = document.getElementById("marketingTrendsSearch");
  const presetBtns      = document.querySelectorAll(".marketing-preset-btn");
  const openFullTrends  = document.getElementById("marketingOpenFullTrends");

  // Mapping kota ke kode Google Trends sub-region Indonesia
  const KOTA_GEO = {
    "Seluruh Indonesia": "ID",
    "Jakarta":      "ID-JK",
    "Bandung":      "ID-JB",
    "Garut":        "ID-JB",
    "Bogor":        "ID-JB",
    "Depok":        "ID-JB",
    "Bekasi":       "ID-JB",
    "Cirebon":      "ID-JB",
    "Tasikmalaya":  "ID-JB",
    "Surabaya":     "ID-JI",
    "Malang":       "ID-JI",
    "Medan":        "ID-SU",
    "Semarang":     "ID-JT",
    "Makassar":     "ID-SN",
    "Bali":         "ID-BA",
    "Yogyakarta":   "ID-YO",
    "Palembang":    "ID-SS",
    "Balikpapan":   "ID-KI",
    "Pekanbaru":    "ID-RI",
    "Banjarmasin":  "ID-KS",
    "Manado":       "ID-SA",
  };
  const GEO_STORAGE_KEY = "kasir-migi-mkt-geo";

  function getSavedGeo() {
    return localStorage.getItem(GEO_STORAGE_KEY) || "ID";
  }

  function buildTrendsUrl(keyword, geo) {
    const g = geo || getSavedGeo();
    const req = JSON.stringify({ comparisonItem: [{ keyword, geo: g, time: "today 3-m" }], category: 0, property: "" });
    return "https://trends.google.com/trends/embed/explore/TIMESERIES?req=" + encodeURIComponent(req) + "&tz=-420&lang=id";
  }

  // Render dropdown pilih kota di section Tren Pencarian
  (function renderGeoSelector() {
    const container = document.getElementById("marketingGeoSelector");
    if (!container) return;
    const savedGeo = getSavedGeo();
    const opts = Object.entries(KOTA_GEO).map(([label, code]) =>
      `<option value="${code}"${code === savedGeo ? " selected" : ""}>${label}</option>`
    ).join("");
    container.innerHTML = `
      <label class="mkt-label" style="margin-bottom:4px;display:block;">📍 Lokasi Pencarian</label>
      <select class="mkt-input" id="marketingGeoSelect" style="height:38px;min-width:180px;">${opts}</select>`;
    const sel = container.querySelector("#marketingGeoSelect");
    if (sel) {
      sel.addEventListener("change", () => {
        localStorage.setItem(GEO_STORAGE_KEY, sel.value);
        const kw = keywordInput ? keywordInput.value.trim() || "kopi susu" : "kopi susu";
        if (trendsFrame) trendsFrame.src = buildTrendsUrl(kw, sel.value);
      });
    }
  })();

  if (trendsSearchBtn && keywordInput) {
    trendsSearchBtn.addEventListener("click", () => {
      const kw = keywordInput.value.trim();
      if (kw && trendsFrame) trendsFrame.src = buildTrendsUrl(kw);
    });
    keywordInput.addEventListener("keydown", (e) => { if (e.key === "Enter") trendsSearchBtn.click(); });
  }
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (keywordInput) keywordInput.value = btn.dataset.keyword;
      if (trendsFrame) trendsFrame.src = buildTrendsUrl(btn.dataset.keyword);
    });
  });
  if (openFullTrends) {
    openFullTrends.addEventListener("click", () => {
      const kw = keywordInput ? encodeURIComponent(keywordInput.value.trim() || "kopi susu") : "kopi+susu";
      window.open("https://trends.google.com/trends/explore?q=" + kw + "&geo=" + getSavedGeo(), "_blank", "noopener");
    });
  }

  // ── Radar Lokal ───────────────────────────────────────────────

  (function initRadarLokal() {
    const RADAR_KEY = "kasir-migi-radar-competitors";

    // Reverse-map geo code → city name & URL slug for delivery apps
    const GEO_CITY = {
      "ID":    { label: "Indonesia",   maps: "kafe+kopi",           gofood: "",          grabfood: "" },
      "ID-JK": { label: "Jakarta",     maps: "kafe+kopi+Jakarta",   gofood: "jakarta",   grabfood: "jakarta" },
      "ID-JB": { label: "Jawa Barat",  maps: "kafe+kopi+Bandung",   gofood: "bandung",   grabfood: "bandung" },
      "ID-JI": { label: "Jawa Timur",  maps: "kafe+kopi+Surabaya",  gofood: "surabaya",  grabfood: "surabaya" },
      "ID-JT": { label: "Semarang",    maps: "kafe+kopi+Semarang",  gofood: "semarang",  grabfood: "semarang" },
      "ID-YO": { label: "Yogyakarta",  maps: "kafe+kopi+Yogyakarta",gofood: "yogyakarta",grabfood: "yogyakarta" },
      "ID-SU": { label: "Medan",       maps: "kafe+kopi+Medan",     gofood: "medan",     grabfood: "medan" },
      "ID-SN": { label: "Makassar",    maps: "kafe+kopi+Makassar",  gofood: "makassar",  grabfood: "makassar" },
      "ID-BA": { label: "Bali",        maps: "kafe+kopi+Bali",      gofood: "bali",      grabfood: "bali" },
      "ID-SS": { label: "Palembang",   maps: "kafe+kopi+Palembang", gofood: "palembang", grabfood: "palembang" },
      "ID-KI": { label: "Balikpapan",  maps: "kafe+kopi+Balikpapan",gofood: "",          grabfood: "" },
      "ID-RI": { label: "Pekanbaru",   maps: "kafe+kopi+Pekanbaru", gofood: "",          grabfood: "" },
      "ID-KS": { label: "Banjarmasin", maps: "kafe+kopi+Banjarmasin",gofood: "",         grabfood: "" },
      "ID-SA": { label: "Manado",      maps: "kafe+kopi+Manado",    gofood: "",          grabfood: "" },
    };

    function getCity() {
      const geo  = getSavedGeo();
      const base = GEO_CITY[geo] || GEO_CITY["ID"];
      // Read actual city name from the geo dropdown (handles Garut, Bogor, Bekasi, etc.
      // that share the same ID-JB code but need their own Maps query)
      const sel = document.getElementById("marketingGeoSelect");
      if (sel && sel.selectedIndex >= 0) {
        const label = sel.options[sel.selectedIndex].text;
        if (label && label !== "Seluruh Indonesia") {
          return {
            ...base,
            label,
            maps: "kafe+kopi+" + label.replace(/\s+/g, "+"),
          };
        }
      }
      return base;
    }

    // Update label + links based on saved geo
    function updateLinks() {
      const city = getCity();
      const cityLabel = document.getElementById("mktRadarCityLabel");
      if (cityLabel) cityLabel.textContent = city.label;

      const mapsLink = document.getElementById("mktMapsLink");
      if (mapsLink) {
        mapsLink.href = "https://www.google.com/maps/search/" + city.maps + "/";
      }

      const gofoodLink = document.getElementById("mktGofoodLink");
      if (gofoodLink) {
        gofoodLink.href = city.gofood
          ? "https://gofood.co.id/" + city.gofood + "/restaurant?search=kopi"
          : "https://gofood.co.id/";
      }

      const grabfoodLink = document.getElementById("mktGrabfoodLink");
      if (grabfoodLink) {
        grabfoodLink.href = city.grabfood
          ? "https://food.grab.com/id/en/s?keyword=kopi&city=" + city.grabfood
          : "https://food.grab.com/id/en/";
      }

      const shopeefoodLink = document.getElementById("mktShopeefoodLink");
      if (shopeefoodLink) {
        shopeefoodLink.href = "https://shopee.co.id/universal-link/menu_search?keyword=kopi";
      }
    }

    // ── Competitor notes table ────────────────────────────────────

    function loadCompetitors() {
      return readJson(RADAR_KEY, []);
    }

    function saveCompetitors(list) {
      writeJson(RADAR_KEY, list);
    }

    function renderCompetitors() {
      const list = loadCompetitors();
      const container = document.getElementById("mktCompetitorList");
      if (!container) return;

      if (list.length === 0) {
        container.innerHTML = `
          <div class="mkt-competitor-empty">
            <i class="ph ph-binoculars" aria-hidden="true"></i>
            <span>Belum ada catatan — tambah kompetitor lokal kamu</span>
          </div>`;
        return;
      }

      container.innerHTML = list.map((c, i) => `
        <div class="mkt-competitor-row">
          <div class="mkt-competitor-info">
            <span class="mkt-competitor-name">${escHtml(c.name)}</span>
            ${c.menu ? `<span class="mkt-competitor-menu">${escHtml(c.menu)}</span>` : ""}
          </div>
          <div class="mkt-competitor-meta">
            ${c.price ? `<span class="mkt-competitor-price"><i class="ph ph-tag" aria-hidden="true"></i> Rp${Number(c.price).toLocaleString("id")}</span>` : ""}
            ${c.note ? `<span class="mkt-competitor-note">${escHtml(c.note)}</span>` : ""}
          </div>
          <button class="ghost-icon-btn" data-delete-competitor="${i}" title="Hapus" type="button" aria-label="Hapus kompetitor">
            <i class="ph ph-trash-simple" aria-hidden="true"></i>
          </button>
        </div>`).join("");

      container.querySelectorAll("[data-delete-competitor]").forEach(btn => {
        btn.addEventListener("click", () => {
          const idx = parseInt(btn.dataset.deleteCompetitor);
          const list = loadCompetitors();
          list.splice(idx, 1);
          saveCompetitors(list);
          renderCompetitors();
        });
      });
    }

    function showAddForm() {
      const container = document.getElementById("mktCompetitorList");
      if (!container || container.querySelector(".mkt-competitor-form")) return;

      const form = document.createElement("div");
      form.className = "mkt-competitor-form";
      form.innerHTML = `
        <div class="mkt-competitor-form-grid">
          <input class="mkt-input" id="cmpName"  placeholder="Nama kafe / warung *" type="text" />
          <input class="mkt-input" id="cmpMenu"  placeholder="Menu andalan (opsional)" type="text" />
          <input class="mkt-input" id="cmpPrice" placeholder="Harga (Rp)" type="number" min="0" step="500" />
          <input class="mkt-input" id="cmpNote"  placeholder="Catatan singkat (opsional)" type="text" />
        </div>
        <div class="mkt-competitor-form-actions">
          <button class="primary-button compact" id="cmpSaveBtn" type="button">Simpan</button>
          <button class="secondary-button compact" id="cmpCancelBtn" type="button">Batal</button>
        </div>`;
      container.prepend(form);

      form.querySelector("#cmpCancelBtn").addEventListener("click", () => {
        form.remove();
      });

      form.querySelector("#cmpSaveBtn").addEventListener("click", () => {
        const name  = form.querySelector("#cmpName").value.trim();
        const menu  = form.querySelector("#cmpMenu").value.trim();
        const price = form.querySelector("#cmpPrice").value.trim();
        const note  = form.querySelector("#cmpNote").value.trim();
        if (!name) { form.querySelector("#cmpName").focus(); return; }
        const list = loadCompetitors();
        list.push({ name, menu, price: price ? Number(price) : null, note });
        saveCompetitors(list);
        form.remove();
        renderCompetitors();
      });

      form.querySelector("#cmpName").focus();
    }

    const addBtn = document.getElementById("mktAddCompetitorBtn");
    if (addBtn) addBtn.addEventListener("click", showAddForm);

    updateLinks();
    renderCompetitors();

    // Re-sync links when geo selector changes
    const geoSel = document.getElementById("marketingGeoSelect");
    if (geoSel) {
      geoSel.addEventListener("change", () => setTimeout(updateLinks, 50));
    }
  })();

  // ── Strategi Penjualan AI ─────────────────────────────────────

  function buildStrategy() {
    const history = (typeof getHistory === "function" ? getHistory() : [])
      .filter((t) => !t.deleted && t.orderType !== "staff_drink" && t.paid > 0);

    if (history.length < 3) {
      return `<div class="mkt-insight-empty">Belum cukup data transaksi untuk generate strategi. Terus catat pesanan ya!</div>`;
    }

    const now = new Date();
    const weekAgo  = new Date(now); weekAgo.setDate(now.getDate() - 7);
    const monthAgo = new Date(now); monthAgo.setDate(now.getDate() - 30);

    const thisWeek  = history.filter((t) => new Date(t.createdAt) >= weekAgo);
    const thisMonth = history.filter((t) => new Date(t.createdAt) >= monthAgo);

    // ── Hitung frekuensi item & revenue per item ──────────────────
    const itemQty = new Map(), itemRev = new Map(), itemPrice = new Map();
    thisMonth.forEach((t) => {
      (t.items || []).forEach((item) => {
        const qty = item.qty || 1;
        const rev = (item.price || 0) * qty;
        itemQty.set(item.name, (itemQty.get(item.name) || 0) + qty);
        itemRev.set(item.name, (itemRev.get(item.name) || 0) + rev);
        if (!itemPrice.has(item.name) && item.price > 0) itemPrice.set(item.name, item.price);
      });
    });

    const sortedByQty = [...itemQty.entries()].sort((a, b) => b[1] - a[1]);
    const sortedByRev = [...itemRev.entries()].sort((a, b) => b[1] - a[1]);
    const top3     = sortedByQty.slice(0, 3);
    const slow3    = sortedByQty.slice(-3).filter(([, q]) => q <= 3);
    const topRev1  = sortedByRev[0];

    // ── Market Basket Analysis (MBA) — Apriori dengan threshold ilmiah ──
    // Threshold minimum absolute count & lift berdasarkan ukuran dataset
    // Sumber: Apriori guideline F&B dataset kecil (codefinity.com, geeksforgeeks.org)
    const txnCount = thisMonth.length;
    const mbaMinCount = txnCount < 100 ? 5 : txnCount < 200 ? 7 : 10; // min co-purchase absolut
    const mbaMinConf  = 0.50; // min confidence 50%
    const mbaMinLift  = txnCount < 100 ? 1.0 : 1.2; // lift > 1 = genuine association

    const itemCountMap = new Map();
    const pairCountMap = new Map();
    thisMonth.forEach((t) => {
      const names = [...new Set((t.items || []).map((i) => i.name).filter(Boolean))];
      names.forEach((n) => itemCountMap.set(n, (itemCountMap.get(n) || 0) + 1));
      for (let i = 0; i < names.length; i++) {
        for (let j = i + 1; j < names.length; j++) {
          const pair = [names[i], names[j]].sort().join("|");
          pairCountMap.set(pair, (pairCountMap.get(pair) || 0) + 1);
        }
      }
    });

    // Cari pasangan dengan lift tertinggi yang lolos semua threshold
    let bestPair = null, bestLift = 0;
    pairCountMap.forEach((count, pair) => {
      if (count < mbaMinCount) return;
      const [A, B] = pair.split("|");
      const suppA  = (itemCountMap.get(A) || 0) / txnCount;
      const suppB  = (itemCountMap.get(B) || 0) / txnCount;
      const suppAB = count / txnCount;
      if (!suppA || !suppB) return;
      const confidence = suppAB / suppA;
      const lift = confidence / suppB;
      if (confidence >= mbaMinConf && lift >= mbaMinLift && lift > bestLift) {
        bestLift = lift;
        bestPair = { name: pair.replace("|", " + "), count, lift: lift.toFixed(1) };
      }
    });

    // ── Jam sepi (opportunity window) ────────────────────────────
    // Hanya hitung jam dalam rentang operasional Kopi Migi: 10.00–22.00
    const OPEN_HOUR  = 10; // jam buka
    const CLOSE_HOUR = 22; // jam tutup (eksklusif, slot terakhir adalah 21.xx)
    const hourMap = new Map();
    thisWeek.forEach((t) => {
      const h = new Date(t.createdAt).getHours();
      if (h >= OPEN_HOUR && h < CLOSE_HOUR) {
        hourMap.set(h, (hourMap.get(h) || 0) + 1);
      }
    });
    // Tambahkan semua slot operasional agar jam yang belum ada transaksi tetap masuk (nilai 0)
    for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
      if (!hourMap.has(h)) hourMap.set(h, 0);
    }
    const allHours = [...hourMap.entries()].sort((a, b) => a[1] - b[1]);

    // ── Rata-rata nilai transaksi ─────────────────────────────────
    const avgOrder = thisMonth.length > 0
      ? Math.round(thisMonth.reduce((s, t) => s + (t.paid || 0), 0) / thisMonth.length)
      : 0;

    // ── Hitung transaksi single-item vs multi-item ────────────────
    const singleItem = thisMonth.filter((t) => (t.items || []).reduce((s, i) => s + (i.qty || 1), 0) === 1).length;
    const upsellRate = thisMonth.length > 0 ? Math.round((singleItem / thisMonth.length) * 100) : 0;

    // ── Generate kartu strategi ───────────────────────────────────
    const cards = [];

    // 1. Bundling — hanya tampil jika lolos uji lift MBA (asosiasi nyata, bukan kebetulan)
    if (bestPair) {
      const parts = bestPair.name.split(" + ");
      const p1 = itemPrice.get(parts[0]) || 0;
      const p2 = itemPrice.get(parts[1]) || 0;
      // Diskon 10% aman untuk GM kopi 65–75% (break-even hanya butuh +14% lebih transaksi)
      const bundlePrice = p1 + p2 > 0 ? Math.round((p1 + p2) * 0.9 / 500) * 500 : null;
      cards.push({
        icon: `<i class="ph ph-gift" aria-hidden="true"></i>`,
        label: "Bundling Rekomendasi",
        title: bestPair.name,
        desc: `Dibeli bersamaan ${bestPair.count}× bulan ini dengan asosiasi kuat (lift ${bestPair.lift}×). Bundling diskon 10%${bundlePrice ? " — harga Rp" + bundlePrice.toLocaleString("id") : ""} bisa naikkan average ticket.`,
        action: "Buat Promo",
        type: "highlight",
      });
    }

    // 2. Promo item kurang laku (boost dengan diskon / bundle dengan bestseller)
    if (slow3.length > 0 && top3.length > 0) {
      const slowName = slow3[0][0];
      const topName  = top3[0][0];
      cards.push({
        icon: `<i class="ph ph-megaphone" aria-hidden="true"></i>`,
        label: "Promo Item Sepi",
        title: `Gabungkan "${slowName}" dengan "${topName}"`,
        desc: `${slowName} hanya terjual ${slow3[0][1]}× bulan ini. Buat paket promo "beli ${topName} gratis diskon ${slowName}" untuk menghabiskan stok.`,
        action: "Ide Konten",
        type: "warn",
      });
    }

    // 3. Upsell — jika banyak transaksi single item
    if (upsellRate > 50 && avgOrder > 0) {
      cards.push({
        icon: `<i class="ph ph-trend-up" aria-hidden="true"></i>`,
        label: "Peluang Upsell",
        title: `${upsellRate}% pelanggan beli 1 item saja`,
        desc: `Rata-rata order Rp${avgOrder.toLocaleString("id")}. Latih kasir untuk tawarin tambahan: "Mau tambah roti/snack?" atau buat paket combo hemat.`,
        action: "Script Kasir",
        type: "default",
      });
    }

    // 4. Jam sepi → flash sale / happy hour
    // Exclude jam buka (OPEN_HOUR) dan jam menjelang tutup (CLOSE_HOUR-1) — itu memang sepi natural
    // Hanya tampilkan 1 slot paling sepi, dan hanya jika memang jauh di bawah rata-rata
    const avgHourlyOrders = thisWeek.length / (CLOSE_HOUR - OPEN_HOUR) || 1;
    const quietSlots = allHours
      .filter(([h]) => h > OPEN_HOUR && h < CLOSE_HOUR - 1) // exclude jam buka & menjelang tutup
      .filter(([, cnt]) => cnt < avgHourlyOrders * 0.6);    // hanya jika < 60% rata-rata
    if (quietSlots.length > 0) {
      const [h, cnt] = quietSlots[0]; // ambil 1 yang paling sepi saja
      const hStr  = (h < 10 ? "0" + h : "" + h);
      const hEnd  = (h + 1 < 10 ? "0" + (h + 1) : "" + (h + 1));
      const hLabel = `${hStr}.00–${hEnd}.00`;
      const hhDesc = cnt === 0
        ? `Jam ${hStr}.00 minggu ini kosong sama sekali. Coba announce flash sale 30 menit sebelumnya di WA/IG Story — pelanggan yang sudah niat ke sini butuh "trigger".`
        : `Jam ${hStr}.00 cuma ${cnt} order minggu ini — jauh di bawah rata-rata (${Math.round(avgHourlyOrders)} order/jam). Kasih diskon 15% khusus jam ini bisa langsung ramai.`;
      cards.push({
        icon: `<i class="ph ph-lightning" aria-hidden="true"></i>`,
        label: "Happy Hour",
        title: `Flash Sale jam ${hLabel}`,
        desc: hhDesc,
        action: "Jadwalkan",
        type: "default",
      });
    }

    // 4b. Hari lesu — analisis hari mana yang paling sepi (data 2 bulan terakhir, selalu tampil)
    const DAY_NAMES = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
    const DAY_SHORT = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
    const twoMonthsAgo = new Date(now); twoMonthsAgo.setDate(now.getDate() - 60);
    const history2m = history.filter((t) => new Date(t.createdAt) >= twoMonthsAgo);
    // Akumulasi revenue & hitung berapa kali tiap hari muncul dalam 60 hari
    const dayRev2m = new Map();
    const dayOcc2m = new Map();
    history2m.forEach((t) => {
      const d = new Date(t.createdAt).getDay();
      dayRev2m.set(d, (dayRev2m.get(d) || 0) + (t.paid || 0));
    });
    // Hitung kemunculan per hari berdasarkan kalender aktual (bukan cuma transaksi)
    for (let d = 0; d < 7; d++) {
      let occ = 0;
      for (let offset = 0; offset < 60; offset++) {
        const day = new Date(now); day.setDate(now.getDate() - offset);
        if (day.getDay() === d) occ++;
      }
      dayOcc2m.set(d, occ);
    }
    // Rata-rata revenue per hari
    const dayAvg2m = [...Array(7).keys()].map((d) => ({
      d,
      name: DAY_NAMES[d],
      short: DAY_SHORT[d],
      avg: dayOcc2m.get(d) > 0 ? Math.round((dayRev2m.get(d) || 0) / dayOcc2m.get(d)) : 0,
    }));
    const sorted2m   = [...dayAvg2m].sort((a, b) => a.avg - b.avg);
    const slowestDay = sorted2m[0];
    const busiestDay = sorted2m[sorted2m.length - 1];
    const dropPct2m  = busiestDay.avg > 0 ? Math.round((1 - slowestDay.avg / busiestDay.avg) * 100) : 0;

    // Ranking bar teks (terendah → tertinggi) untuk desc
    const maxAvg = busiestDay.avg || 1;
    const rankingLines = sorted2m.map((day, i) => {
      const barLen  = Math.round((day.avg / maxAvg) * 8);
      const bar     = "█".repeat(barLen) + "░".repeat(8 - barLen);
      const label   = i === 0 ? " ← paling sepi" : i === sorted2m.length - 1 ? " ← terbaik" : "";
      return `${day.short}: ${bar} Rp${day.avg.toLocaleString("id")}${label}`;
    }).join("\n");

    // Insight kontekstual: baca pola weekday vs weekend
    const isWeekend = slowestDay.d === 0 || slowestDay.d === 6;
    const isMonday  = slowestDay.d === 1;
    const isMidweek = slowestDay.d >= 2 && slowestDay.d <= 4;
    let whatAction;
    if (isWeekend) {
      whatAction = `Cek apakah ada event rutin di sekitar yang menarik orang keluar — kalau iya, coba pasang promo atau konten khusus hari ${slowestDay.name}.`;
    } else if (isMonday) {
      whatAction = `WA Broadcast ringan tiap Minggu malam bisa bantu — cukup reminder menu, bukan promo.`;
    } else if (isMidweek) {
      whatAction = `Coba double poin loyalty khusus hari ${slowestDay.name} biar pelanggan lama lebih sering balik.`;
    } else {
      whatAction = `Jadwalkan 1–2 konten IG/TikTok khusus hari ${slowestDay.name} selama sebulan, lihat apakah traffic naik.`;
    }

    cards.push({
      icon: `<i class="ph ph-chart-line-down" aria-hidden="true"></i>`,
      label: "Hari Lesu",
      title: `${slowestDay.name} paling sepi — ${dropPct2m}% di bawah ${busiestDay.name}`,
      desc: `Rata-rata ${slowestDay.name} Rp${slowestDay.avg.toLocaleString("id")}/hari vs ${busiestDay.name} Rp${busiestDay.avg.toLocaleString("id")} — selisih konsisten 2 bulan terakhir. ${whatAction}`,
      action: "Buat Promo",
      type: "default",
    });


    // 5. Menu bintang untuk konten & promosi
    if (topRev1) {
      cards.push({
        icon: `<i class="ph ph-star" aria-hidden="true"></i>`,
        label: "Menu Andalan",
        title: topRev1[0],
        desc: `Kontribusi revenue terbesar bulan ini (Rp${topRev1[1].toLocaleString("id")}). Jadikan bintang konten IG/TikTok — foto menarik = traffic organik.`,
        action: "Buat Konten",
        type: "highlight",
      });
    }

    // 6. Target omzet minggu depan — EWMA 4 minggu (α=0.3)
    // Lebih akurat dari flat +10% karena memperhitungkan tren aktual
    // Sumber: ACCA Global, EWMA forecasting standard untuk bisnis kecil
    const EWMA_ALPHA = 0.3;
    const weeklyRevHistory = [];
    for (let w = 3; w >= 0; w--) {
      const wStart = new Date(now); wStart.setDate(now.getDate() - (w + 1) * 7);
      const wEnd   = new Date(now); wEnd.setDate(now.getDate() - w * 7);
      const wRev = history
        .filter((t) => { const d = new Date(t.createdAt); return d >= wStart && d < wEnd; })
        .reduce((s, t) => s + (t.paid || 0), 0);
      if (wRev > 0) weeklyRevHistory.push(wRev);
    }
    const currentWeekRev = thisWeek.reduce((s, t) => s + (t.paid || 0), 0);
    if (weeklyRevHistory.length >= 2) {
      let ewma = weeklyRevHistory[0];
      for (let i = 1; i < weeklyRevHistory.length; i++) {
        ewma = EWMA_ALPHA * weeklyRevHistory[i] + (1 - EWMA_ALPHA) * ewma;
      }
      const ewmaTarget   = Math.round(ewma * 1.05 / 1000) * 1000;
      const ewmaGrowthPct = currentWeekRev > 0
        ? Math.round(((ewmaTarget / currentWeekRev) - 1) * 100)
        : 5;
      cards.push({
        icon: `<i class="ph ph-target" aria-hidden="true"></i>`,
        label: "Target Minggu Depan",
        title: "Rp" + ewmaTarget.toLocaleString("id"),
        desc: `Dihitung dari tren 4 minggu terakhir (EWMA) + proyeksi tumbuh ${ewmaGrowthPct > 0 ? "+" : ""}${ewmaGrowthPct}%. Fokus: konsistensi jam ramai, 3–5 post IG/TikTok per minggu, 1 broadcast WA.`,
        action: null,
        type: "default",
      });
    } else if (currentWeekRev > 0) {
      const fallbackTarget = Math.round(currentWeekRev * 1.05 / 1000) * 1000;
      cards.push({
        icon: `<i class="ph ph-target" aria-hidden="true"></i>`,
        label: "Target Minggu Depan",
        title: "Rp" + fallbackTarget.toLocaleString("id"),
        desc: `Naik ~5% dari minggu ini (Rp${currentWeekRev.toLocaleString("id")}). Butuh lebih banyak data historis untuk proyeksi tren akurat.`,
        action: null,
        type: "default",
      });
    }

    if (cards.length === 0) {
      return `<div class="mkt-insight-empty">Belum cukup variasi data untuk strategi. Catat lebih banyak transaksi!</div>`;
    }

    return cards.map((c) => `
      <div class="mkt-strategy-card ${c.type === "highlight" ? "highlight" : c.type === "warn" ? "warn" : ""}">
        <div class="mkt-strategy-header">
          <span class="mkt-strategy-icon">${c.icon}</span>
          <span class="mkt-strategy-label">${escHtml(c.label)}</span>
        </div>
        <span class="mkt-strategy-title">${escHtml(c.title)}</span>
        <span class="mkt-strategy-desc">${escHtml(c.desc)}</span>
        ${c.action ? `<button class="mkt-strategy-action" type="button" data-strat-action="${escHtml(c.action)}" data-strat-title="${escHtml(c.title)}" data-strat-desc="${escHtml(c.desc)}" data-strat-label="${escHtml(c.label)}">${escHtml(c.action)} →</button>` : ""}
      </div>`).join("");
  }

  // ── Modal Sistem Strategi ─────────────────────────────────────

  function openStrategyModal(action, title, desc, label) {
    // Hapus modal lama jika ada
    document.querySelectorAll(".strat-modal-backdrop").forEach((el) => el.remove());

    let modalContent = "";

    if (action === "Buat Promo") {
      // Parse harga bundling dari desc
      const priceMatch = desc.match(/Rp([\d.]+)/);
      const suggestedPrice = priceMatch ? priceMatch[1].replace(/\./g, "") : "";
      const parts = title.split(" + ");
      const item1 = parts[0] || "";
      const item2 = parts[1] || "";

      modalContent = `
        <div class="strat-modal-header">
          <span class="strat-modal-icon"><i class="ph ph-gift" aria-hidden="true"></i></span>
          <div>
            <h2 class="strat-modal-title">Buat Promo Bundling</h2>
            <p class="strat-modal-subtitle">${escHtml(title)}</p>
          </div>
        </div>
        <div class="strat-modal-body">
          <div class="strat-form-row">
            <div class="strat-field">
              <label class="strat-label">Nama Paket Promo</label>
              <input id="stratPromoName" class="strat-input" type="text" value="Paket ${escHtml(item1.split(" ")[0])} + ${escHtml(item2.split(" ")[0])}" />
            </div>
          </div>
          <div class="strat-form-row">
            <div class="strat-field">
              <label class="strat-label">Harga Normal (total)</label>
              <input id="stratPromoOriginal" class="strat-input" type="number" placeholder="Misal 27000" />
            </div>
            <div class="strat-field">
              <label class="strat-label">Harga Promo Bundling</label>
              <input id="stratPromoPrice" class="strat-input" type="number" value="${escHtml(suggestedPrice)}" placeholder="Misal 24500" />
            </div>
          </div>
          <div class="strat-form-row">
            <div class="strat-field">
              <label class="strat-label">Berlaku hingga</label>
              <input id="stratPromoDuration" class="strat-input" type="date" value="${escHtml(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10))}" />
            </div>
            <div class="strat-field">
              <label class="strat-label">Catatan tambahan</label>
              <input id="stratPromoNote" class="strat-input" type="text" placeholder="Misal: khusus dine-in" />
            </div>
          </div>
          <div class="strat-preview-box" id="stratBundlePreview">
            <div class="strat-preview-label"><i class="ph ph-instagram-logo" aria-hidden="true"></i> Preview Caption IG/WA</div>
            <div class="strat-preview-text" id="stratBundleCaption">Isi harga untuk generate caption otomatis ✨</div>
            <button class="strat-copy-btn" type="button" id="stratCopyCaption"><i class="ph ph-copy" aria-hidden="true"></i> Salin</button>
          </div>
        </div>
        <div class="strat-modal-footer">
          <button class="secondary-button" type="button" id="stratModalCancel">Batal</button>
          <button class="primary-button" type="button" id="stratModalSave"><i class="ph ph-check" aria-hidden="true"></i> Simpan Promo</button>
        </div>`;
    } else if (action === "Ide Konten") {
      const lines = desc.split(". ");
      const slowItem = title.replace(/^Gabungkan "|" dengan.*$/g, "").replace(/^Gabungkan "/, "").split('"')[0];
      const topItem = title.split('"')[2]?.replace('" dengan "', "").replace('"', "") || "";

      const captions = [
        `🔥 PROMO SPESIAL HARI INI!\n\n${title.replace(/"/g, "")}\n\nBeli ${topItem || "menu favorit kamu"} dan dapatkan diskon spesial untuk ${slowItem || "menu pilihan"}!\n\nYuk mampir ke Kopi Migi! ☕\n\n#KopiMigi #PromoKopi #CoffeeLover`,
        `✨ Jangan sampai kehabisan!\n\nSekarang ada paket hemat yang sayang banget dilewatin. Dua favorit dalam satu harga spesial!\n\n📍 Kopi Migi\n⏰ Hari ini aja!\n\n#KopiMigi #KopiMurah #CoffeeTime`,
        `☕ Spill rahasia menu Kopi Migi yang jarang diorder padahal enak banget...\n\n[video/reels produk]\n\nLink order di bio! 🔗\n\n#KopiMigi #HiddenGem #CoffeeTok`,
      ];

      modalContent = `
        <div class="strat-modal-header">
          <span class="strat-modal-icon warn"><i class="ph ph-megaphone" aria-hidden="true"></i></span>
          <div>
            <h2 class="strat-modal-title">Ide Konten & Caption</h2>
            <p class="strat-modal-subtitle">${escHtml(title)}</p>
          </div>
        </div>
        <div class="strat-modal-body">
          <p class="strat-context-note"><i class="ph ph-info" aria-hidden="true"></i> ${escHtml(desc)}</p>
          <div class="strat-caption-tabs" id="stratCaptionTabs">
            <button class="strat-tab active" data-tab="0" type="button">Caption 1</button>
            <button class="strat-tab" data-tab="1" type="button">Caption 2</button>
            <button class="strat-tab" data-tab="2" type="button">Reels/TikTok</button>
          </div>
          <div class="strat-caption-panel">
            ${captions.map((cap, i) => `<div class="strat-caption-content ${i === 0 ? "active" : ""}" data-cap="${i}"><pre class="strat-caption-pre">${escHtml(cap)}</pre></div>`).join("")}
            <button class="strat-copy-btn mt-4" type="button" id="stratCopyActiveCaption"><i class="ph ph-copy" aria-hidden="true"></i> Salin Caption</button>
          </div>
          <div class="strat-platform-section">
            <div class="strat-label" style="margin-bottom:10px;">Langsung jadwalkan ke kalender:</div>
            <div class="strat-platform-row">
              <label class="mkt-platform-check" data-platform="ig"><input type="checkbox" value="ig" checked /> <span class="mkt-platform-dot ig">IG</span> Instagram</label>
              <label class="mkt-platform-check" data-platform="tt"><input type="checkbox" value="tt" /> <span class="mkt-platform-dot tt">TT</span> TikTok</label>
              <label class="mkt-platform-check" data-platform="wa"><input type="checkbox" value="wa" /> <span class="mkt-platform-dot wa">WA</span> WhatsApp</label>
            </div>
            <div class="strat-form-row" style="margin-top:10px;">
              <div class="strat-field">
                <label class="strat-label">Jam posting</label>
                <input id="stratContentTime" class="strat-input" type="time" value="10:00" style="width:110px;" />
              </div>
            </div>
          </div>
        </div>
        <div class="strat-modal-footer">
          <button class="secondary-button" type="button" id="stratModalCancel">Tutup</button>
          <button class="primary-button" type="button" id="stratModalSave"><i class="ph ph-calendar-plus" aria-hidden="true"></i> Tambah ke Kalender</button>
        </div>`;
    } else if (action === "Jadwalkan") {
      // Parse jam dari title misal "Flash Sale jam 09.00–10.00"
      const hourMatch = title.match(/jam (\d+)/);
      const h = hourMatch ? parseInt(hourMatch[1]) : 9;
      const hStr = (h < 10 ? "0" + h : "" + h) + ":00";
      const hLabel = (h < 10 ? "0" + h : h) + ".00–" + (h + 1) + ".00";

      modalContent = `
        <div class="strat-modal-header">
          <span class="strat-modal-icon"><i class="ph ph-lightning" aria-hidden="true"></i></span>
          <div>
            <h2 class="strat-modal-title">Jadwalkan Happy Hour</h2>
            <p class="strat-modal-subtitle">Flash Sale ${escHtml(hLabel)}</p>
          </div>
        </div>
        <div class="strat-modal-body">
          <p class="strat-context-note"><i class="ph ph-info" aria-hidden="true"></i> ${escHtml(desc)}</p>
          <div class="strat-happy-hour-preview">
            <div class="strat-hh-badge"><i class="ph ph-lightning" aria-hidden="true"></i> Flash Sale aktif ${escHtml(hLabel)}</div>
            <div class="strat-form-row" style="margin-top:16px;">
              <div class="strat-field">
                <label class="strat-label">Diskon yang ditawarkan</label>
                <div style="display:flex;align-items:center;gap:6px;">
                  <input id="stratHHDiscount" class="strat-input" type="number" min="5" max="30" step="1" value="15" style="width:72px;text-align:center;" />
                  <span style="color:var(--muted);font-size:14px;">%</span>
                </div>
                <div id="stratHHBreakEven" style="font-size:11px;color:var(--muted);margin-top:4px;"></div>
              </div>
              <div class="strat-field">
                <label class="strat-label">Jam mulai promosi konten</label>
                <input id="stratHHNotifTime" class="strat-input" type="time" value="${escHtml(hStr)}" style="width:110px;" />
              </div>
            </div>
            <div class="strat-form-row">
              <div class="strat-field" style="flex:1;">
                <label class="strat-label">Platform posting</label>
                <div class="strat-platform-row">
                  <label class="mkt-platform-check" data-platform="ig"><input type="checkbox" value="ig" checked /> <span class="mkt-platform-dot ig">IG</span> Instagram</label>
                  <label class="mkt-platform-check" data-platform="wa"><input type="checkbox" value="wa" checked /> <span class="mkt-platform-dot wa">WA</span> WhatsApp</label>
                  <label class="mkt-platform-check" data-platform="tt"><input type="checkbox" value="tt" /> <span class="mkt-platform-dot tt">TT</span> TikTok</label>
                </div>
              </div>
            </div>
          </div>
          <div class="strat-preview-box" style="margin-top:16px;">
            <div class="strat-preview-label"><i class="ph ph-megaphone" aria-hidden="true"></i> Caption otomatis</div>
            <div class="strat-preview-text" id="stratHHCaption">⚡ FLASH SALE sekarang!\n\nDiskon 15% untuk SEMUA MENU jam ${escHtml(hLabel)} aja!\n\nBuruan ke Kopi Migi sebelum habis! ☕🔥\n\n#KopiMigi #FlashSale #HappyHour</div>
            <button class="strat-copy-btn" type="button" id="stratHHCopyCaption"><i class="ph ph-copy" aria-hidden="true"></i> Salin</button>
          </div>
        </div>
        <div class="strat-modal-footer">
          <button class="secondary-button" type="button" id="stratModalCancel">Batal</button>
          <button class="primary-button" type="button" id="stratModalSave"><i class="ph ph-calendar-plus" aria-hidden="true"></i> Jadwalkan ke Kalender</button>
        </div>`;
    } else if (action === "Script Kasir") {
      // Parse persentase upsell dari title
      const pctMatch = title.match(/(\d+)%/);
      const pct = pctMatch ? pctMatch[1] : "50";
      const avgMatch = desc.match(/Rp([\d.,]+)/);
      const avg = avgMatch ? avgMatch[1] : "0";

      const scripts = [
        { label: "Tawaran Tambahan", text: `"Boleh tambahin snack atau roti untuk teman minum kopinya kak? Ada [nama snack] yang pas banget!"` },
        { label: "Paket Combo", text: `"Kak, kalau mau hemat bisa ambil paket combo — dapet [item 1] + [item 2] lebih murah Rp[harga]. Mau dicoba?"` },
        { label: "Size Up", text: `"Mau ukuran yang lebih besar kak? Tambah Rp[selisih] aja dapet size large, lebih worth it!"` },
        { label: "Loyalty", text: `"Kak udah pernah coba [menu baru]? Lagi hits banget dan banyak yang repeat order — mau coba?"` },
      ];

      modalContent = `
        <div class="strat-modal-header">
          <span class="strat-modal-icon"><i class="ph ph-trend-up" aria-hidden="true"></i></span>
          <div>
            <h2 class="strat-modal-title">Script Upsell Kasir</h2>
            <p class="strat-modal-subtitle">${escHtml(pct)}% pelanggan beli 1 item — potensi upsell besar</p>
          </div>
        </div>
        <div class="strat-modal-body">
          <div class="strat-upsell-stats">
            <div class="strat-stat-pill warn"><i class="ph ph-user" aria-hidden="true"></i> ${escHtml(pct)}% single-item order</div>
            <div class="strat-stat-pill"><i class="ph ph-currency-circle-dollar" aria-hidden="true"></i> Avg order Rp${escHtml(avg)}</div>
          </div>
          <p class="strat-context-note" style="margin-top:12px;"><i class="ph ph-lightbulb" aria-hidden="true"></i> Pilih script untuk disalin dan diajarkan ke kasir:</p>
          <div class="strat-script-list">
            ${scripts.map((s, i) => `
              <div class="strat-script-item" data-script="${i}">
                <div class="strat-script-label">${escHtml(s.label)}</div>
                <div class="strat-script-text">${escHtml(s.text)}</div>
                <button class="strat-copy-btn compact" type="button" data-copy-script="${i}"><i class="ph ph-copy" aria-hidden="true"></i> Salin</button>
              </div>`).join("")}
          </div>
          <div class="strat-preview-box" style="margin-top:16px;">
            <div class="strat-preview-label"><i class="ph ph-note" aria-hidden="true"></i> Tips untuk manajer</div>
            <div class="strat-preview-text">Latih kasir untuk tawarin upsell setiap transaksi. Target: naikkan rata-rata order dari Rp${escHtml(avg)} ke Rp${escHtml(String(Math.round((parseInt(avg.replace(/\./g, "")) || 0) * 1.2)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") || avg)}. Review hasilnya setiap 7 hari.</div>
          </div>
        </div>
        <div class="strat-modal-footer">
          <button class="secondary-button" type="button" id="stratModalCancel">Tutup</button>
          <button class="primary-button" type="button" id="stratModalSave"><i class="ph ph-check-circle" aria-hidden="true"></i> Tandai Sudah Dilatih</button>
        </div>`;
    } else if (action === "Buat Konten") {
      const itemName = title;
      const revMatch = desc.match(/Rp([\d.,]+)/);
      const rev = revMatch ? revMatch[1] : "0";

      const captions = [
        `⭐ Menu ANDALAN Kopi Migi!\n\n✨ ${itemName}\n\nSudah jadi favorit banyak pelanggan setia kami. Rasanya? Wajib dicoba sendiri 😍\n\n📍 Kopi Migi\n📲 Order via link di bio\n\n#KopiMigi #${itemName.replace(/\s+/g, "")} #CoffeeLover #KopiEnak`,
        `☕ Behind the scenes: gimana ${itemName} dibuat?\n\n[Rekam proses pembuatan]\n\nSetiap cup dibuat dengan penuh cinta ❤️\n\n#KopiMigi #BehindTheScenes #CraftCoffee`,
        `🤌 Review jujur ${itemName} dari Kopi Migi...\n\n[Customer testimonial / video unboxing]\n\n"[Tulis kutipan review pelanggan asli]"\n\nMau review produk kami? Tag @kopimigi! 📸\n\n#KopiMigi #Review #CoffeeReview`,
      ];

      modalContent = `
        <div class="strat-modal-header">
          <span class="strat-modal-icon"><i class="ph ph-star" aria-hidden="true"></i></span>
          <div>
            <h2 class="strat-modal-title">Konten Menu Andalan</h2>
            <p class="strat-modal-subtitle">${escHtml(itemName)} — Revenue terbesar bulan ini</p>
          </div>
        </div>
        <div class="strat-modal-body">
          <div class="strat-upsell-stats">
            <div class="strat-stat-pill highlight"><i class="ph ph-crown" aria-hidden="true"></i> #1 Revenue Bulan Ini</div>
            <div class="strat-stat-pill"><i class="ph ph-currency-circle-dollar" aria-hidden="true"></i> Rp${escHtml(rev)} total</div>
          </div>
          <div class="strat-caption-tabs" id="stratCaptionTabs" style="margin-top:16px;">
            <button class="strat-tab active" data-tab="0" type="button">Feed / Carousel</button>
            <button class="strat-tab" data-tab="1" type="button">Behind the Scene</button>
            <button class="strat-tab" data-tab="2" type="button">Review UGC</button>
          </div>
          <div class="strat-caption-panel">
            ${captions.map((cap, i) => `<div class="strat-caption-content ${i === 0 ? "active" : ""}" data-cap="${i}"><pre class="strat-caption-pre">${escHtml(cap)}</pre></div>`).join("")}
            <button class="strat-copy-btn mt-4" type="button" id="stratCopyActiveCaption"><i class="ph ph-copy" aria-hidden="true"></i> Salin Caption</button>
          </div>
          <div class="strat-platform-section" style="margin-top:16px;">
            <div class="strat-label" style="margin-bottom:8px;">Jadwalkan ke kalender konten:</div>
            <div class="strat-platform-row">
              <label class="mkt-platform-check" data-platform="ig"><input type="checkbox" value="ig" checked /> <span class="mkt-platform-dot ig">IG</span> Instagram</label>
              <label class="mkt-platform-check" data-platform="tt"><input type="checkbox" value="tt" checked /> <span class="mkt-platform-dot tt">TT</span> TikTok</label>
              <label class="mkt-platform-check" data-platform="wa"><input type="checkbox" value="wa" /> <span class="mkt-platform-dot wa">WA</span> WhatsApp</label>
            </div>
            <div class="strat-form-row" style="margin-top:10px;">
              <div class="strat-field">
                <label class="strat-label">Jam posting</label>
                <input id="stratContentTime" class="strat-input" type="time" value="10:00" style="width:110px;" />
              </div>
            </div>
          </div>
        </div>
        <div class="strat-modal-footer">
          <button class="secondary-button" type="button" id="stratModalCancel">Tutup</button>
          <button class="primary-button" type="button" id="stratModalSave"><i class="ph ph-calendar-plus" aria-hidden="true"></i> Tambah ke Kalender</button>
        </div>`;
    } else {
      return; // action tidak dikenal
    }

    // Buat backdrop + modal
    const backdrop = document.createElement("div");
    backdrop.className = "strat-modal-backdrop";
    backdrop.innerHTML = `
      <div class="strat-modal" role="dialog" aria-modal="true" aria-label="${escHtml(action)}">
        <button class="strat-modal-close" type="button" aria-label="Tutup"><i class="ph ph-x" aria-hidden="true"></i></button>
        ${modalContent}
      </div>`;
    document.body.appendChild(backdrop);

    // Animasi masuk
    requestAnimationFrame(() => backdrop.classList.add("open"));

    // Tutup modal
    function closeModal() {
      backdrop.classList.remove("open");
      backdrop.addEventListener("transitionend", () => backdrop.remove(), { once: true });
    }

    backdrop.querySelector(".strat-modal-close").addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
    document.getElementById("stratModalCancel")?.addEventListener("click", closeModal);

    // ── Logika per action ──────────────────────────────────────

    if (action === "Buat Promo") {
      // Live preview caption saat harga berubah
      function updateBundleCaption() {
        const name = document.getElementById("stratPromoName")?.value || title;
        const original = document.getElementById("stratPromoOriginal")?.value;
        const price = document.getElementById("stratPromoPrice")?.value;
        const note = document.getElementById("stratPromoNote")?.value;
        const cap = document.getElementById("stratBundleCaption");
        if (!cap) return;
        if (price) {
          const disc = original && parseInt(original) > 0 ? Math.round((1 - parseInt(price) / parseInt(original)) * 100) : null;
          cap.textContent = `🎁 PROMO BUNDLING!\n\n✨ ${name}\n\nNormal: ${original ? "Rp" + parseInt(original).toLocaleString("id") : "—"}\nHarga Paket: Rp${parseInt(price).toLocaleString("id")}${disc ? " (HEMAT " + disc + "%!)" : ""}\n${note ? "\n📝 " + note : ""}\n\nYuk cobain sebelum habis! ☕\n📍 Kopi Migi\n\n#KopiMigi #PromoMigi #Bundling`;
        } else {
          cap.textContent = "Isi harga untuk generate caption otomatis ✨";
        }
      }
      ["stratPromoName", "stratPromoOriginal", "stratPromoPrice", "stratPromoNote"].forEach((id) => {
        document.getElementById(id)?.addEventListener("input", updateBundleCaption);
      });
      document.getElementById("stratCopyCaption")?.addEventListener("click", () => {
        const text = document.getElementById("stratBundleCaption")?.textContent || "";
        navigator.clipboard.writeText(text).then(() => showToast("Caption disalin!"));
      });
      document.getElementById("stratModalSave")?.addEventListener("click", () => {
        const name = document.getElementById("stratPromoName")?.value?.trim();
        const price = document.getElementById("stratPromoPrice")?.value;
        const until = document.getElementById("stratPromoDuration")?.value;
        if (!name) { document.getElementById("stratPromoName")?.focus(); return; }
        showToast(`✅ Promo "${name}" disimpan${until ? " s/d " + until : ""}!`);
        closeModal();
      });
    }

    if (action === "Ide Konten" || action === "Buat Konten") {
      // Tab switching caption
      const tabs = backdrop.querySelectorAll(".strat-tab");
      const contents = backdrop.querySelectorAll(".strat-caption-content");
      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          tabs.forEach((t) => t.classList.remove("active"));
          contents.forEach((c) => c.classList.remove("active"));
          tab.classList.add("active");
          backdrop.querySelector(`.strat-caption-content[data-cap="${tab.dataset.tab}"]`)?.classList.add("active");
        });
      });
      // Platform check toggle
      backdrop.querySelectorAll(".mkt-platform-check").forEach((lbl) => {
        lbl.addEventListener("click", () => {
          const cb = lbl.querySelector("input");
          if (cb) { cb.checked = !cb.checked; lbl.classList.toggle("checked", cb.checked); }
        });
      });
      document.getElementById("stratCopyActiveCaption")?.addEventListener("click", () => {
        const active = backdrop.querySelector(".strat-caption-content.active pre");
        if (active) navigator.clipboard.writeText(active.textContent).then(() => showToast("Caption disalin!"));
      });
      document.getElementById("stratModalSave")?.addEventListener("click", () => {
        const time = document.getElementById("stratContentTime")?.value || "10:00";
        const platforms = [...backdrop.querySelectorAll(".mkt-platform-check input:checked")].map((cb) => cb.value);
        const calData = readJson ? readJson(storageKeys.marketingHashtags + "-cal", {}) : {};
        const today = dateKey(new Date());
        calData[today] = calData[today] || [];
        calData[today].push({ type: action === "Buat Konten" ? "Produk" : "Promo", time, platforms });
        if (typeof writeJson === "function") writeJson(storageKeys.marketingHashtags + "-cal", calData);
        if (typeof renderCalendar === "function") renderCalendar();
        showToast("✅ Dijadwalkan ke kalender konten!");
        closeModal();
      });
    }

    if (action === "Jadwalkan") {
      // Update caption & break-even info saat diskon berubah (real-time)
      // Break-even formula (contribution margin analysis): ΔQ/Q = d / (GM - d)
      // Gross margin kopi Indonesia umumnya 65–75%; pakai 70% sebagai baseline
      const HH_GROSS_MARGIN = 0.70;
      function updateHHCaption() {
        const discInput = document.getElementById("stratHHDiscount");
        const disc = Math.max(5, Math.min(30, Number(discInput?.value || 15)));
        const hourMatch = title.match(/jam (\d+)/);
        const h = hourMatch ? parseInt(hourMatch[1]) : 10;
        const hStr = (h < 10 ? "0" + h : "" + h);
        const hEnd = (h + 1 < 10 ? "0" + (h + 1) : "" + (h + 1));
        const hLabel = `${hStr}.00–${hEnd}.00`;

        // Break-even volume increase yang dibutuhkan
        const discDec = disc / 100;
        const beEl = document.getElementById("stratHHBreakEven");
        if (beEl) {
          if (discDec >= HH_GROSS_MARGIN) {
            beEl.innerHTML = `<span style="color:#ef4444;">⚠️ Diskon terlalu besar — margin habis.</span>`;
          } else {
            const neededLift = Math.round((discDec / (HH_GROSS_MARGIN - discDec)) * 100);
            const safeColor = neededLift <= 20 ? "#16a34a" : neededLift <= 35 ? "#b45309" : "#ef4444";
            const emoji = neededLift <= 20 ? "✅" : neededLift <= 35 ? "⚠️" : "🔴";
            beEl.innerHTML = `<span style="color:${safeColor};">${emoji} Butuh +${neededLift}% lebih transaksi untuk balik modal diskon ini.</span>`;
          }
        }

        const cap = document.getElementById("stratHHCaption");
        if (cap) cap.textContent = `⚡ FLASH SALE sekarang!\n\nDiskon ${disc}% untuk SEMUA MENU jam ${hLabel} aja!\n\nBuruan ke Kopi Migi sebelum habis! ☕🔥\n\n#KopiMigi #FlashSale #HappyHour`;
      }
      updateHHCaption(); // init on open
      document.getElementById("stratHHDiscount")?.addEventListener("input", updateHHCaption);
      document.getElementById("stratHHCopyCaption")?.addEventListener("click", () => {
        const text = document.getElementById("stratHHCaption")?.textContent || "";
        navigator.clipboard.writeText(text).then(() => showToast("Caption disalin!"));
      });
      // Platform toggle
      backdrop.querySelectorAll(".mkt-platform-check").forEach((lbl) => {
        lbl.addEventListener("click", () => {
          const cb = lbl.querySelector("input");
          if (cb) { cb.checked = !cb.checked; lbl.classList.toggle("checked", cb.checked); }
        });
      });
      document.getElementById("stratModalSave")?.addEventListener("click", () => {
        const time = document.getElementById("stratHHNotifTime")?.value || "10:00";
        const platforms = [...backdrop.querySelectorAll(".mkt-platform-check input:checked")].map((cb) => cb.value);
        const calData = readJson ? readJson(storageKeys.marketingHashtags + "-cal", {}) : {};
        const today = dateKey(new Date());
        calData[today] = calData[today] || [];
        calData[today].push({ type: "Promo", time, platforms });
        if (typeof writeJson === "function") writeJson(storageKeys.marketingHashtags + "-cal", calData);
        if (typeof renderCalendar === "function") renderCalendar();
        showToast("⚡ Happy Hour dijadwalkan!");
        closeModal();
      });
    }

    if (action === "Script Kasir") {
      const scriptTexts = [
        `"Boleh tambahin snack atau roti untuk teman minum kopinya kak? Ada [nama snack] yang pas banget!"`,
        `"Kak, kalau mau hemat bisa ambil paket combo — dapet [item 1] + [item 2] lebih murah Rp[harga]. Mau dicoba?"`,
        `"Mau ukuran yang lebih besar kak? Tambah Rp[selisih] aja dapet size large, lebih worth it!"`,
        `"Kak udah pernah coba [menu baru]? Lagi hits banget dan banyak yang repeat order — mau coba?"`,
      ];
      backdrop.querySelectorAll("[data-copy-script]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = parseInt(btn.dataset.copyScript);
          navigator.clipboard.writeText(scriptTexts[idx]).then(() => showToast("Script disalin!"));
        });
      });
      document.getElementById("stratModalSave")?.addEventListener("click", () => {
        showToast("✅ Kasir sudah dilatih — dicatat!");
        closeModal();
      });
    }

    // Fokus ke modal untuk aksesibilitas
    backdrop.querySelector(".strat-modal")?.focus();
  }

  // ── CSS Modal Strategi (injeksi sekali) ───────────────────────
  if (!document.getElementById("stratModalCSS")) {
    const style = document.createElement("style");
    style.id = "stratModalCSS";
    style.textContent = `
      .strat-modal-backdrop {
        position: fixed; inset: 0; z-index: 1100;
        background: rgba(0,0,0,0); backdrop-filter: blur(0px);
        display: flex; align-items: center; justify-content: center;
        padding: 16px; transition: background 0.25s, backdrop-filter 0.25s;
      }
      .strat-modal-backdrop.open {
        background: rgba(0,0,0,0.45); backdrop-filter: blur(4px);
      }
      .strat-modal {
        background: var(--surface, #fff); border-radius: 18px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.18);
        width: 100%; max-width: 540px; max-height: 90vh; overflow-y: auto;
        position: relative; outline: none;
        transform: translateY(24px) scale(0.97); opacity: 0;
        transition: transform 0.28s cubic-bezier(.22,1,.36,1), opacity 0.22s;
      }
      .strat-modal-backdrop.open .strat-modal {
        transform: translateY(0) scale(1); opacity: 1;
      }
      .strat-modal-close {
        position: absolute; top: 14px; right: 14px; z-index: 2;
        width: 32px; height: 32px; border-radius: 50%;
        border: none; background: var(--surface-raised, #f3f4f6);
        cursor: pointer; display: flex; align-items: center; justify-content: center;
        color: var(--text-secondary, #6b7280); font-size: 16px;
        transition: background 0.15s;
      }
      .strat-modal-close:hover { background: var(--border-light, #e5e7eb); }
      .strat-modal-header {
        display: flex; align-items: flex-start; gap: 14px;
        padding: 24px 24px 16px;
        border-bottom: 1px solid var(--border-light, #f0f0f0);
      }
      .strat-modal-icon {
        width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
        background: rgba(0,52,155,0.1); display: flex; align-items: center;
        justify-content: center; font-size: 22px; color: #00349b;
      }
      .strat-modal-icon.warn {
        background: rgba(234,179,8,0.12); color: #b45309;
      }
      .strat-modal-title { font-size: 17px; font-weight: 700; margin: 0 0 3px; line-height: 1.3; }
      .strat-modal-subtitle { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 0; }
      .strat-modal-body { padding: 20px 24px; display: flex; flex-direction: column; gap: 14px; }
      .strat-modal-footer {
        padding: 16px 24px; border-top: 1px solid var(--border-light, #f0f0f0);
        display: flex; justify-content: flex-end; gap: 10px;
      }
      .strat-form-row { display: flex; gap: 12px; flex-wrap: wrap; }
      .strat-field { display: flex; flex-direction: column; gap: 5px; flex: 1; min-width: 140px; }
      .strat-label { font-size: 12px; font-weight: 600; color: var(--text-secondary, #6b7280); text-transform: uppercase; letter-spacing: 0.04em; }
      .strat-input {
        border: 1.5px solid var(--border-light, #e5e7eb); border-radius: 8px;
        padding: 8px 12px; font-size: 14px; font-family: inherit;
        background: var(--surface, #fff); color: var(--text, #111);
        transition: border-color 0.15s;
      }
      .strat-input:focus { outline: none; border-color: #00349b; }
      .strat-preview-box {
        background: var(--surface-raised, #f8f9fa); border-radius: 12px;
        padding: 14px 16px; border: 1px solid var(--border-light, #eee);
      }
      .strat-preview-label {
        font-size: 11px; font-weight: 700; text-transform: uppercase;
        letter-spacing: 0.05em; color: var(--text-secondary, #6b7280); margin-bottom: 8px;
        display: flex; align-items: center; gap: 5px;
      }
      .strat-preview-text {
        font-size: 13px; line-height: 1.6; white-space: pre-line;
        color: var(--text, #111); margin-bottom: 10px;
      }
      .strat-copy-btn {
        display: inline-flex; align-items: center; gap: 6px;
        background: rgba(0,52,155,0.08); color: #00349b;
        border: none; border-radius: 7px; padding: 6px 12px;
        font-size: 12px; font-weight: 600; cursor: pointer;
        transition: background 0.15s;
      }
      .strat-copy-btn:hover { background: rgba(0,52,155,0.15); }
      .strat-copy-btn.compact { padding: 4px 10px; font-size: 11px; }
      .strat-copy-btn.mt-4 { margin-top: 10px; }
      .strat-context-note {
        font-size: 13px; color: var(--text-secondary, #6b7280); line-height: 1.5;
        background: var(--surface-raised, #f8f9fa); border-radius: 8px;
        padding: 10px 12px; display: flex; gap: 7px; align-items: flex-start;
      }
      .strat-context-note i { flex-shrink: 0; margin-top: 1px; }
      .strat-caption-tabs {
        display: flex; gap: 4px; border-bottom: 2px solid var(--border-light, #eee);
        padding-bottom: 0;
      }
      .strat-tab {
        padding: 7px 14px; border: none; background: none; cursor: pointer;
        font-size: 13px; font-weight: 600; color: var(--text-secondary, #6b7280);
        border-bottom: 2px solid transparent; margin-bottom: -2px;
        transition: color 0.15s, border-color 0.15s;
      }
      .strat-tab.active { color: #00349b; border-bottom-color: #00349b; }
      .strat-caption-panel { padding-top: 12px; }
      .strat-caption-content { display: none; }
      .strat-caption-content.active { display: block; }
      .strat-caption-pre {
        font-family: inherit; font-size: 13px; line-height: 1.7; white-space: pre-line;
        background: var(--surface-raised, #f8f9fa); padding: 12px 14px;
        border-radius: 10px; color: var(--text, #111); margin: 0;
        border: 1px solid var(--border-light, #eee);
      }
      .strat-platform-section { }
      .strat-platform-row { display: flex; flex-wrap: wrap; gap: 8px; }
      .strat-upsell-stats { display: flex; flex-wrap: wrap; gap: 8px; }
      .strat-stat-pill {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;
        background: var(--surface-raised, #f3f4f6); color: var(--text-secondary, #555);
      }
      .strat-stat-pill.warn { background: rgba(234,179,8,0.12); color: #b45309; }
      .strat-stat-pill.highlight { background: rgba(0,52,155,0.1); color: #00349b; }
      .strat-script-list { display: flex; flex-direction: column; gap: 10px; }
      .strat-script-item {
        background: var(--surface-raised, #f8f9fa); border-radius: 10px;
        padding: 12px 14px; border: 1px solid var(--border-light, #eee);
      }
      .strat-script-label { font-size: 11px; font-weight: 700; color: #00349b; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
      .strat-script-text { font-size: 13px; line-height: 1.5; color: var(--text, #111); margin-bottom: 8px; font-style: italic; }
      .strat-happy-hour-preview { }
      .strat-hh-badge {
        display: inline-flex; align-items: center; gap: 6px;
        background: linear-gradient(135deg, #7c3aed, #00349b);
        color: white; border-radius: 20px; padding: 6px 16px;
        font-size: 13px; font-weight: 700;
      }
    `;
    document.head.appendChild(style);
  }

  const strategyGrid = document.getElementById("mktStrategyGrid");
  if (strategyGrid) {
    // Event delegation: pasang sekali saja (tidak terduplikasi setiap renderStrategy)
    strategyGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-strat-action]");
      if (!btn) return;
      openStrategyModal(
        btn.dataset.stratAction,
        btn.dataset.stratTitle,
        btn.dataset.stratDesc,
        btn.dataset.stratLabel
      );
    });
  }

  function renderStrategy() {
    const grid = document.getElementById("mktStrategyGrid");
    if (!grid) return;
    grid.innerHTML = buildStrategy();
  }

  // ── Insight Penjualan ─────────────────────────────────────────

  const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];


  function buildInsight() {
    const history = (typeof getHistory === "function" ? getHistory() : [])
      .filter((t) => !t.deleted && t.orderType !== "staff_drink" && t.paid > 0);

    const now = new Date();
    const todayKey = dateKey(now);
    const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
    const twoWeeksAgo = new Date(now); twoWeeksAgo.setDate(now.getDate() - 14);

    // This week vs last week
    const thisWeek = history.filter((t) => new Date(t.createdAt) >= weekAgo);
    const lastWeek = history.filter((t) => {
      const d = new Date(t.createdAt);
      return d >= twoWeeksAgo && d < weekAgo;
    });

    const thisRev = thisWeek.reduce((s, t) => s + (t.paid || 0), 0);
    const lastRev = lastWeek.reduce((s, t) => s + (t.paid || 0), 0);
    const revDiff = lastRev > 0 ? Math.round(((thisRev - lastRev) / lastRev) * 100) : null;

    // Item counts this week
    const itemMap = new Map();
    thisWeek.forEach((t) => {
      (t.items || []).forEach((item) => {
        itemMap.set(item.name, (itemMap.get(item.name) || 0) + (item.qty || 1));
      });
    });
    const sorted = [...itemMap.entries()].sort((a, b) => b[1] - a[1]);
    const topItem = sorted[0];
    const slowItem = sorted[sorted.length - 1];

    // Peak hour this week
    const hourMap = new Map();
    thisWeek.forEach((t) => {
      const h = new Date(t.createdAt).getHours();
      hourMap.set(h, (hourMap.get(h) || 0) + 1);
    });
    const peakHour = [...hourMap.entries()].sort((a, b) => b[1] - a[1])[0];

    // Today count
    const todayCount = history.filter((t) => dateKey(t.createdAt) === todayKey).length;

    const cards = [];

    // Revenue card
    if (thisRev > 0) {
      const sign = revDiff !== null ? (revDiff >= 0 ? "+" : "") + revDiff + "% vs minggu lalu" : "7 hari terakhir";
      cards.push({ label: "Omzet 7 Hari", value: "Rp" + thisRev.toLocaleString("id"), sub: sign, type: revDiff !== null && revDiff >= 0 ? "highlight" : "warn" });
    }

    // Today
    cards.push({ label: "Transaksi Hari Ini", value: todayCount + " order", sub: "", type: "default" });

    // Top item
    if (topItem) {
      cards.push({ label: "Terlaris Minggu Ini", value: topItem[0], sub: topItem[1] + " cup terjual — bahan konten yang kuat", type: "highlight" });
    }

    // Slow item
    if (slowItem && sorted.length > 1 && slowItem[1] <= 2) {
      cards.push({ label: "Kurang Laku", value: slowItem[0], sub: slowItem[1] + " cup — coba jadikan promo", type: "warn" });
    }

    // Peak hour
    if (peakHour) {
      const h = peakHour[0];
      const label = h < 10 ? "0" + h : "" + h;
      cards.push({ label: "Jam Paling Ramai", value: label + ".00–" + (h + 1) + ".00", sub: "Posting konten 1–2 jam sebelum ini", type: "default" });
    }

    if (cards.length === 0) {
      return '<div class="mkt-insight-empty">Belum ada data transaksi. Mulai kasir dulu ya!</div>';
    }

    return cards.map((c) => `
      <div class="mkt-insight-card ${c.type === "highlight" ? "highlight" : c.type === "warn" ? "warn" : ""}">
        <span class="mkt-insight-label">${escHtml(c.label)}</span>
        <span class="mkt-insight-value">${escHtml(c.value)}</span>
        ${c.sub ? `<span class="mkt-insight-sub">${escHtml(c.sub)}</span>` : ""}
      </div>`).join("");
  }

  function renderInsight() {
    const grid = document.getElementById("mktInsightGrid");
    if (grid) grid.innerHTML = buildInsight();
  }

  const refreshBtn = document.getElementById("mktRefreshInsight");
  if (refreshBtn) refreshBtn.addEventListener("click", renderInsight);
  const refreshStratBtn = document.getElementById("mktRefreshStrategy");
  if (refreshStratBtn) refreshStratBtn.addEventListener("click", renderStrategy);


  // ── Kalender Konten ───────────────────────────────────────────

  const CONTENT_TYPES = ["Story", "Promo", "Produk", "Reels"];
  const PLATFORMS = [
    { key: "ig", label: "IG" },
    { key: "tt", label: "TT" },
    { key: "th", label: "Th" },
    { key: "wa", label: "WA" },
  ];

  function loadCalendarData() {
    return readJson(storageKeys.marketingHashtags + "-cal", {});
  }
  function saveCalendarData(data) {
    writeJson(storageKeys.marketingHashtags + "-cal", data);
  }

  function getWeekDates() {
    const today = new Date();
    const day = today.getDay(); // 0=Sun
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((day + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }

  function renderCalendar() {
    const cal = document.getElementById("mktCalendar");
    if (!cal) return;
    const data = loadCalendarData();
    const todayKey = dateKey(new Date());
    const weekDates = getWeekDates();

    cal.innerHTML = weekDates.map((d) => {
      const dk = dateKey(d);
      const isToday = dk === todayKey;
      const dayLabel = DAYS[d.getDay()] + " " + d.getDate();
      const entries = data[dk] || [];

      const slotsHtml = entries.map((entry, idx) => {
        const plIcons = (entry.platforms || []).map((p) =>
          `<span class="mkt-platform-dot ${p}" title="${p.toUpperCase()}">${p === "th" ? "Th" : p.toUpperCase()}</span>`
        ).join("");
        return `
          <div class="mkt-cal-slot has-entry" data-date="${dk}" data-idx="${idx}">
            <div class="mkt-cal-slot-text">
              <span class="mkt-cal-slot-type">${escHtml(entry.type || "—")}</span>
              <span class="mkt-cal-slot-time">${escHtml(entry.time || "")}</span>
            </div>
            <div class="mkt-cal-platform-icons">${plIcons}</div>
            <button class="icon-button mkt-del-slot" data-date="${dk}" data-idx="${idx}" type="button" title="Hapus">
              <i class="ph ph-x" aria-hidden="true"></i>
            </button>
          </div>`;
      }).join("");

      return `
        <div class="mkt-cal-row${isToday ? " today-row" : ""}">
          <span class="mkt-cal-day${isToday ? " today" : ""}">${dayLabel}</span>
          <div class="mkt-cal-slots">
            ${slotsHtml}
            <button class="mkt-add-slot-btn" data-date="${dk}" type="button">
              <i class="ph ph-plus" aria-hidden="true"></i> Tambah jadwal
            </button>
          </div>
        </div>`;
    }).join("");

    // Bind add buttons
    cal.querySelectorAll(".mkt-add-slot-btn").forEach((btn) => {
      btn.addEventListener("click", () => openSlotForm(btn.dataset.date, btn));
    });

    // Bind delete buttons
    cal.querySelectorAll(".mkt-del-slot").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const dk = btn.dataset.date;
        const idx = parseInt(btn.dataset.idx);
        const data = loadCalendarData();
        if (data[dk]) { data[dk].splice(idx, 1); if (!data[dk].length) delete data[dk]; }
        saveCalendarData(data);
        renderCalendar();
      });
    });
  }

  function openSlotForm(dk, addBtn) {
    // Remove any existing inline form
    document.querySelectorAll(".mkt-inline-form").forEach((f) => f.remove());

    const typeOpts = CONTENT_TYPES.map((t) =>
      `<option value="${t}">${t}</option>`
    ).join("");
    const platChecks = PLATFORMS.map((p) =>
      `<label class="mkt-platform-check" data-platform="${p.key}">
        <input type="checkbox" value="${p.key}" />
        <span class="mkt-platform-dot ${p.key}">${p.label}</span> ${p.key.toUpperCase()}
      </label>`
    ).join("");

    const form = document.createElement("div");
    form.className = "mkt-inline-form";
    form.innerHTML = `
      <div class="mkt-inline-form-row">
        <div class="mkt-field" style="flex:1;">
          <label class="mkt-label">Jenis konten</label>
          <select class="mkt-input mkt-slot-type" style="height:38px;">${typeOpts}</select>
        </div>
        <div class="mkt-field">
          <label class="mkt-label">Jam</label>
          <input type="time" class="mkt-input mkt-slot-time" value="08:00" style="width:100px;" />
        </div>
      </div>
      <div>
        <label class="mkt-label" style="display:block;margin-bottom:6px;">Platform</label>
        <div class="mkt-platform-checks">${platChecks}</div>
      </div>
      <div class="mkt-inline-form-row">
        <button class="primary-button compact mkt-slot-save" type="button" data-date="${dk}">Simpan</button>
        <button class="secondary-button compact mkt-slot-cancel" type="button">Batal</button>
      </div>`;

    // Toggle platform check style
    form.querySelectorAll(".mkt-platform-check").forEach((label) => {
      label.addEventListener("click", () => {
        const cb = label.querySelector("input");
        cb.checked = !cb.checked;
        label.classList.toggle("checked", cb.checked);
      });
    });

    addBtn.parentNode.insertBefore(form, addBtn);

    form.querySelector(".mkt-slot-cancel").addEventListener("click", () => form.remove());
    form.querySelector(".mkt-slot-save").addEventListener("click", () => {
      const type = form.querySelector(".mkt-slot-type").value;
      const time = form.querySelector(".mkt-slot-time").value;
      const platforms = [...form.querySelectorAll(".mkt-platform-check input:checked")].map((cb) => cb.value);

      const data = loadCalendarData();
      if (!data[dk]) data[dk] = [];
      data[dk].push({ type, time, platforms });
      saveCalendarData(data);

      // Schedule notification
      scheduleNotification({ type, time, dk, platforms });

      form.remove();
      renderCalendar();
      showToast("Jadwal ditambahkan!");
    });
  }

  // ── Notifikasi Browser ────────────────────────────────────────

  const notifBtn = document.getElementById("mktNotifPermBtn");

  function checkNotifPermission() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default" && notifBtn) {
      notifBtn.hidden = false;
    }
  }

  if (notifBtn) {
    notifBtn.addEventListener("click", async () => {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        notifBtn.hidden = true;
        showToast("Notifikasi diaktifkan!");
      }
    });
  }

  function scheduleNotification({ type, time, dk, platforms }) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const [h, m] = time.split(":").map(Number);
    const [year, month, day] = dk.split("-").map(Number);
    const fireAt = new Date(year, month - 1, day, h, m, 0);
    const msUntil = fireAt.getTime() - Date.now();
    if (msUntil <= 0) return;
    const platLabel = platforms.length ? platforms.map((p) => p.toUpperCase()).join(", ") : "";
    setTimeout(() => {
      new Notification("Kopi Migi — Saatnya Posting!", {
        body: `${type}${platLabel ? " di " + platLabel : ""} — jadwal ${time}`,
        icon: "/assets/logo-miginew.png",
        tag: `mkt-${dk}-${time}`,
      });
    }, msUntil);
  }

  // Re-schedule all saved notifications on page load
  function rescheduleAll() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const data = loadCalendarData();
    Object.entries(data).forEach(([dk, entries]) => {
      (entries || []).forEach((entry) => scheduleNotification({ ...entry, dk }));
    });
  }

  // ── Helper ────────────────────────────────────────────────────

  function escHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  // ── Init ──────────────────────────────────────────────────────

  function ensureTrendsFrameLoaded() {
    if (trendsFrame && !trendsFrame.getAttribute("src") && trendsFrame.dataset.src) {
      const kw = keywordInput ? keywordInput.value.trim() || "kopi susu" : "kopi susu";
      trendsFrame.src = buildTrendsUrl(kw, getSavedGeo());
    }
  }

  function renderMarketingView() {
    ensureTrendsFrameLoaded();
    renderInsight();
    renderCalendar();
    renderStrategy();
  }
  window._renderMarketingView = renderMarketingView;

  checkNotifPermission();
  rescheduleAll();

  if (document.querySelector("#view-marketing")?.classList.contains("active")) {
    renderMarketingView();
    setTimeout(renderMarketingView, 1200);
  }

  // Hook view switch
  const _orig = window.setActiveView;
  if (typeof _orig === "function") {
    window.setActiveView = function (viewName, opts) {
      const result = _orig(viewName, opts);
      if (viewName === "marketing") renderMarketingView();
      return result;
    };
  }

})();
