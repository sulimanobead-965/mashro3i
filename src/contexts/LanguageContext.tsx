import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'ar' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  dir: 'rtl' | 'ltr';
}

const translations: Record<Language, Record<string, string>> = {
  ar: {
    // Header
    'app.title': 'مشروعي',
    'app.subtitle': 'MASHRO3I',
    'logout': 'تسجيل الخروج',
    'user': 'مستخدم',

    // Main Tabs
    'tabs.home': 'الرئيسية',
    'tabs.costs': 'التكاليف',
    'tabs.budget': 'الميزانية',
    'tabs.reports': 'التقارير',
    'tabs.settings': 'الإعدادات',

    // Budget Tabs
    'budget.obligations': 'الالتزامات',
    'budget.cashFlow': 'التدفقات النقدية',
    'budget.assets': 'الأصول',

    // Image Upload
    'upload.title': 'تحليل الفاتورة بالذكاء الاصطناعي',
    'upload.description': 'ارفع صورة الفاتورة لاستخراج البيانات تلقائياً',
    'upload.button': 'رفع صورة الفاتورة',
    'upload.analyzing': 'جاري التحليل...',
    'upload.manual': 'إضافة يدوية',
    'upload.confirm.title': 'تأكيد البيانات المستخرجة',
    'upload.confirm.description': 'تم استخراج البيانات التالية من الصورة. يرجى المراجعة والتأكيد قبل الإضافة.',
    'upload.extracted': 'البنود المستخرجة',
    'upload.confirm.button': 'تأكيد الإضافة',

    // Costs Table
    'costs.table.title': 'جدول التكاليف',
    'costs.editCategory': 'تعديل الفئة',
    'costs.deleteSelected': 'حذف المحدد',
    'costs.search': 'البحث',
    'costs.search.placeholder': 'ابحث عن بند أو فئة...',
    'costs.category': 'الفئة',
    'costs.allCategories': 'جميع الفئات',
    'costs.fromDate': 'من تاريخ',
    'costs.toDate': 'إلى تاريخ',
    'costs.minValue': 'الحد الأدنى للقيمة',
    'costs.maxValue': 'الحد الأقصى للقيمة',
    'costs.clearFilters': 'مسح الفلاتر',
    'costs.item': 'البند',
    'costs.value': 'القيمة',
    'costs.date': 'التاريخ',
    'costs.actions': 'الإجراءات',
    'costs.noData': 'لا توجد بيانات',
    'costs.displayedItems': 'عدد البنود المعروضة',
    'costs.totalItems': 'إجمالي البنود',
    'costs.grandTotal': 'المجموع الكلي',
    'costs.editItem': 'تعديل البند',
    'costs.confirmDelete': 'تأكيد الحذف',
    'costs.deleteWarning': 'هل أنت متأكد من حذف {count} عنصر؟ لا يمكن التراجع عن هذا الإجراء.',
    'costs.confirmDeleteBtn': 'تأكيد الحذف',
    'costs.updateCategory.title': 'تعديل الفئة للعناصر المحددة',
    'costs.updateCategory.description': 'اختر فئة من القائمة أو اكتب فئة جديدة',
    'costs.selectFromList': 'اختر من القائمة',
    'costs.selectCategory': 'اختر فئة...',
    'costs.orWriteNew': 'أو اكتب فئة جديدة',
    'costs.writeCategoryName': 'اكتب اسم الفئة...',
    'costs.confirmUpdate': 'تأكيد التعديل',
    'costs.saveChanges': 'حفظ التعديلات',

    // Cost Form
    'costForm.title': 'إضافة تكلفة جديدة',
    'costForm.itemName': 'اسم البند',
    'costForm.itemName.placeholder': 'مثال: دفعة أولى تكييف',
    'costForm.value': 'القيمة (د.ك)',
    'costForm.date': 'التاريخ',
    'costForm.category': 'الفئة',
    'costForm.selectCategory': 'اختر الفئة',
    'costForm.submit': 'إضافة التكلفة',
    'costForm.submitting': 'جاري الإضافة...',

    // Reports
    'reports.title': 'التقارير',
    'reports.export': 'تصدير',
    'reports.costs': 'تقارير التكاليف',
    'reports.obligations': 'تقارير الالتزامات',
    'reports.assets': 'تقارير الأصول',
    'reports.costsSummary': 'ملخص التكاليف',
    'reports.totalCosts': 'إجمالي التكاليف',
    'reports.itemsCount': 'عدد البنود',
    'reports.categoriesCount': 'عدد الفئات',
    'reports.costsByCategory': 'التكاليف حسب الفئة',
    'reports.totalObligations': 'إجمالي الالتزامات',
    'reports.obligationsCount': 'عدد الالتزامات',
    'reports.paidAmount': 'المبلغ المدفوع',
    'reports.remainingAmount': 'المبلغ المتبقي',
    'reports.ofTotal': 'من الإجمالي',
    'reports.totalAssets': 'إجمالي الأصول',
    'reports.assetsCount': 'عدد الأصول',
    'reports.typesCount': 'عدد الأنواع',
    'reports.differentTypes': 'أنواع مختلفة من الأصول',
    'reports.averageValue': 'متوسط قيمة الأصل',
    'reports.perAsset': 'لكل أصل',
    'reports.assetsByType': 'توزيع الأصول حسب النوع',
    'reports.type': 'النوع',
    'reports.valueLabel': 'القيمة',
    'reports.percentage': 'النسبة',

    // Obligations
    'obligations.title': 'الالتزامات المطلوبة',
    'obligations.editStatus': 'تعديل الحالة',
    'obligations.delete': 'حذف',
    'obligations.add': 'إضافة التزام',
    'obligations.total': 'إجمالي الالتزامات',
    'obligations.paid': 'المبلغ المدفوع',
    'obligations.remaining': 'المبلغ المتبقي',
    'obligations.category': 'الفئة',
    'obligations.description': 'الوصف',
    'obligations.amount': 'المبلغ',
    'obligations.paidAmount': 'المدفوع',
    'obligations.remainingAmount': 'المتبقي',
    'obligations.dueDate': 'تاريخ الاستحقاق',
    'obligations.status': 'الحالة',
    'obligations.actions': 'إجراءات',
    'obligations.addPayment': 'إضافة دفعة',
    'obligations.status.pending': 'مدفوع جزئياً',
    'obligations.status.paid': 'مدفوع',
    'obligations.status.overdue': 'متأخر',
    'obligations.confirmDelete': 'تأكيد الحذف',
    'obligations.confirmDeleteSingle': 'هل أنت متأكد من حذف هذا الالتزام؟ لا يمكن التراجع عن هذا الإجراء.',
    'obligations.confirmDeleteMultiple': 'هل أنت متأكد من حذف {count} التزام؟ لا يمكن التراجع عن هذا الإجراء.',
    'obligations.updateStatus': 'تحديث الحالة',
    'obligations.updateStatusDescription': 'اختر الحالة الجديدة للالتزامات المحددة',
    'obligations.addPayment.title': 'إضافة دفعة جديدة',
    'obligations.enterPaymentAmount': 'أدخل مبلغ الدفعة',
    'obligations.totalAmount': 'إجمالي المبلغ',
    'obligations.paidSoFar': 'المدفوع حتى الآن',
    'obligations.remainingToPay': 'المتبقي للدفع',
    'obligations.paymentAmount': 'مبلغ الدفعة',

    // Cash Flow
    'cashFlow.title': 'التدفقات النقدية المتوقعة',
    'cashFlow.add': 'إضافة تدفق',
    'cashFlow.expectedIncome': 'الإيرادات المتوقعة',
    'cashFlow.expectedExpenses': 'المصروفات المتوقعة',
    'cashFlow.netFlow': 'صافي التدفق',
    'cashFlow.type': 'النوع',
    'cashFlow.description': 'الوصف',
    'cashFlow.amount': 'المبلغ',
    'cashFlow.expectedDate': 'التاريخ المتوقع',
    'cashFlow.recurring': 'متكرر',
    'cashFlow.actions': 'إجراءات',
    'cashFlow.income': 'إيراد',
    'cashFlow.expense': 'مصروف',
    'cashFlow.yes': 'نعم',
    'cashFlow.no': 'لا',

    // Assets
    'assets.title': 'إدارة الأصول',
    'assets.add': 'إضافة أصل',
    'assets.totalValue': 'إجمالي قيمة الأصول',
    'assets.typesCount': 'عدد أنواع الأصول',
    'assets.distribution': 'توزيع الأصول حسب النوع',
    'assets.name': 'الاسم',
    'assets.type': 'النوع',
    'assets.value': 'القيمة',
    'assets.purchaseDate': 'تاريخ الشراء',
    'assets.notes': 'ملاحظات',
    'assets.actions': 'إجراءات',
    'assets.selectType': 'اختر النوع',
    'assets.confirmDelete': 'تأكيد الحذف',
    'assets.confirmDeleteDescription': 'هل أنت متأكد من حذف هذا الأصل؟ لا يمكن التراجع عن هذا الإجراء.',

    // Settings
    'settings.title': 'الإعدادات',
    'settings.categories': 'البنود',
    'settings.colors': 'الألوان',
    'settings.manageCategories': 'إدارة البنود',
    'settings.manageCategories.description': 'أضف وعدل وحذف بنود التكاليف',
    'settings.categoryName': 'اسم البند',
    'settings.enterCategoryName': 'أدخل اسم البند',
    'settings.color': 'اللون',
    'settings.addCategory': 'إضافة',
    'settings.saveCategories': 'حفظ البنود',
    'settings.resetToDefault': 'إعادة للافتراضي',
    'settings.customizeColors': 'تخصيص الألوان',
    'settings.customizeColors.description': 'غيّر ألوان الصفحة والصناديق',
    'settings.primaryColor': 'اللون الأساسي',
    'settings.backgroundColor': 'لون الخلفية',
    'settings.cardColor': 'لون الصناديق',
    'settings.textColor': 'لون النص',
    'settings.pageTitleColor': 'لون عنوان الصفحة',
    'settings.cardTitleColor': 'لون عنوان الصناديق',
    'settings.preview.pageTitle': 'عنوان الصفحة',
    'settings.preview.cardTitle': 'عنوان الصندوق',
    'settings.preview.sampleText': 'هذا نص تجريبي لمعاينة الألوان المختارة',
    'settings.preview.button': 'زر تجريبي',
    'settings.saveColors': 'حفظ الألوان',

    // Common
    'common.edit': 'تعديل',
    'common.delete': 'حذف',
    'common.save': 'حفظ',
    'common.cancel': 'إلغاء',
    'common.add': 'إضافة',
    'common.search': 'بحث',
    'common.filter': 'تصفية',
    'common.noData': 'لا توجد بيانات',
    'common.loading': 'جاري التحميل...',
    'common.error': 'حدث خطأ',
    'common.success': 'تم بنجاح',
    'common.confirm': 'تأكيد',
    'common.selectCategory': 'اختر الفئة',

    // Auth
    'auth.subtitle': 'نظام إدارة المشاريع والتكاليف',
    'auth.signIn': 'تسجيل الدخول',
    'auth.signUp': 'إنشاء حساب',
    'auth.phone': 'رقم الهاتف',
    'auth.password': 'كلمة المرور',
    'auth.username': 'اسم المستخدم',
    'auth.signInButton': 'تسجيل الدخول',
    'auth.signUpButton': 'إنشاء حساب جديد',
    'auth.signingIn': 'جاري تسجيل الدخول...',
    'auth.signingUp': 'جاري إنشاء الحساب...',

    // Language
    'language': 'اللغة',
    'language.ar': 'العربية',
    'language.en': 'English',

    // Errors & Messages
    'error.fillAllFields': 'الرجاء ملء جميع الحقول',
    'error.loginRequired': 'يجب تسجيل الدخول أولاً',
    'error.addFailed': 'حدث خطأ أثناء الإضافة',
    'error.updateFailed': 'حدث خطأ أثناء التحديث',
    'error.deleteFailed': 'حدث خطأ أثناء الحذف',
    'error.selectImage': 'يرجى اختيار صورة صحيحة',
    'error.imageTooLarge': 'حجم الصورة يجب أن يكون أقل من 20 ميجابايت',
    'error.analysisFailed': 'حدث خطأ أثناء تحليل الصورة',
    'error.noDataInImage': 'لم يتم العثور على بيانات في الصورة',
    'error.noItemsSelected': 'لم يتم تحديد أي عناصر',
    'error.enterCategory': 'الرجاء إدخال أو اختيار فئة',
    'error.enterPaymentAmount': 'الرجاء إدخال مبلغ الدفعة',
    'error.enterValidAmount': 'الرجاء إدخال مبلغ صحيح',
    'error.enterCategoryName': 'يرجى إدخال اسم البند',
    'success.added': 'تمت الإضافة بنجاح',
    'success.updated': 'تم التحديث بنجاح',
    'success.deleted': 'تم الحذف بنجاح',
    'success.saved': 'تم الحفظ بنجاح',
    'success.categorySaved': 'تم حفظ البنود بنجاح',
    'success.colorsSaved': 'تم حفظ الألوان بنجاح',
    'success.colorsReset': 'تم إعادة الألوان للإعدادات الافتراضية',
    'success.categoriesReset': 'تم إعادة البنود للإعدادات الافتراضية',
    'success.costAdded': 'تمت إضافة التكلفة بنجاح',
    'success.projectNameSaved': 'تم حفظ اسم المشروع',
    'success.loggedOut': 'تم تسجيل الخروج بنجاح',
    'success.paymentAdded': 'تمت إضافة الدفعة بنجاح',
  },
  en: {
    // Header
    'app.title': 'MASHRO3I',
    'app.subtitle': 'MASHRO3I',
    'logout': 'Logout',
    'user': 'User',

    // Main Tabs
    'tabs.home': 'Home',
    'tabs.costs': 'Costs',
    'tabs.budget': 'Budget',
    'tabs.reports': 'Reports',
    'tabs.settings': 'Settings',

    // Budget Tabs
    'budget.obligations': 'Obligations',
    'budget.cashFlow': 'Cash Flow',
    'budget.assets': 'Assets',

    // Image Upload
    'upload.title': 'AI Invoice Analysis',
    'upload.description': 'Upload an invoice image to extract data automatically',
    'upload.button': 'Upload Invoice Image',
    'upload.analyzing': 'Analyzing...',
    'upload.manual': 'Manual Entry',
    'upload.confirm.title': 'Confirm Extracted Data',
    'upload.confirm.description': 'The following data was extracted from the image. Please review and confirm before adding.',
    'upload.extracted': 'Extracted Items',
    'upload.confirm.button': 'Confirm & Add',

    // Costs Table
    'costs.table.title': 'Costs Table',
    'costs.editCategory': 'Edit Category',
    'costs.deleteSelected': 'Delete Selected',
    'costs.search': 'Search',
    'costs.search.placeholder': 'Search for item or category...',
    'costs.category': 'Category',
    'costs.allCategories': 'All Categories',
    'costs.fromDate': 'From Date',
    'costs.toDate': 'To Date',
    'costs.minValue': 'Minimum Value',
    'costs.maxValue': 'Maximum Value',
    'costs.clearFilters': 'Clear Filters',
    'costs.item': 'Item',
    'costs.value': 'Value',
    'costs.date': 'Date',
    'costs.actions': 'Actions',
    'costs.noData': 'No data available',
    'costs.displayedItems': 'Displayed Items',
    'costs.totalItems': 'Total Items',
    'costs.grandTotal': 'Grand Total',
    'costs.editItem': 'Edit Item',
    'costs.confirmDelete': 'Confirm Delete',
    'costs.deleteWarning': 'Are you sure you want to delete {count} item(s)? This action cannot be undone.',
    'costs.confirmDeleteBtn': 'Confirm Delete',
    'costs.updateCategory.title': 'Update Category for Selected Items',
    'costs.updateCategory.description': 'Select a category from the list or write a new one',
    'costs.selectFromList': 'Select from list',
    'costs.selectCategory': 'Select category...',
    'costs.orWriteNew': 'Or write a new category',
    'costs.writeCategoryName': 'Write category name...',
    'costs.confirmUpdate': 'Confirm Update',
    'costs.saveChanges': 'Save Changes',

    // Cost Form
    'costForm.title': 'Add New Cost',
    'costForm.itemName': 'Item Name',
    'costForm.itemName.placeholder': 'Example: First AC payment',
    'costForm.value': 'Value (KWD)',
    'costForm.date': 'Date',
    'costForm.category': 'Category',
    'costForm.selectCategory': 'Select Category',
    'costForm.submit': 'Add Cost',
    'costForm.submitting': 'Adding...',

    // Reports
    'reports.title': 'Reports',
    'reports.export': 'Export',
    'reports.costs': 'Cost Reports',
    'reports.obligations': 'Obligation Reports',
    'reports.assets': 'Asset Reports',
    'reports.costsSummary': 'Costs Summary',
    'reports.totalCosts': 'Total Costs',
    'reports.itemsCount': 'Items Count',
    'reports.categoriesCount': 'Categories Count',
    'reports.costsByCategory': 'Costs by Category',
    'reports.totalObligations': 'Total Obligations',
    'reports.obligationsCount': 'Obligations Count',
    'reports.paidAmount': 'Paid Amount',
    'reports.remainingAmount': 'Remaining Amount',
    'reports.ofTotal': 'of Total',
    'reports.totalAssets': 'Total Assets',
    'reports.assetsCount': 'Assets Count',
    'reports.typesCount': 'Types Count',
    'reports.differentTypes': 'Different asset types',
    'reports.averageValue': 'Average Asset Value',
    'reports.perAsset': 'Per Asset',
    'reports.assetsByType': 'Assets by Type',
    'reports.type': 'Type',
    'reports.valueLabel': 'Value',
    'reports.percentage': 'Percentage',

    // Obligations
    'obligations.title': 'Required Obligations',
    'obligations.editStatus': 'Edit Status',
    'obligations.delete': 'Delete',
    'obligations.add': 'Add Obligation',
    'obligations.total': 'Total Obligations',
    'obligations.paid': 'Paid Amount',
    'obligations.remaining': 'Remaining Amount',
    'obligations.category': 'Category',
    'obligations.description': 'Description',
    'obligations.amount': 'Amount',
    'obligations.paidAmount': 'Paid',
    'obligations.remainingAmount': 'Remaining',
    'obligations.dueDate': 'Due Date',
    'obligations.status': 'Status',
    'obligations.actions': 'Actions',
    'obligations.addPayment': 'Add Payment',
    'obligations.status.pending': 'Partially Paid',
    'obligations.status.paid': 'Paid',
    'obligations.status.overdue': 'Overdue',
    'obligations.confirmDelete': 'Confirm Delete',
    'obligations.confirmDeleteSingle': 'Are you sure you want to delete this obligation? This action cannot be undone.',
    'obligations.confirmDeleteMultiple': 'Are you sure you want to delete {count} obligation(s)? This action cannot be undone.',
    'obligations.updateStatus': 'Update Status',
    'obligations.updateStatusDescription': 'Select the new status for selected obligations',
    'obligations.addPayment.title': 'Add New Payment',
    'obligations.enterPaymentAmount': 'Enter Payment Amount',
    'obligations.totalAmount': 'Total Amount',
    'obligations.paidSoFar': 'Paid So Far',
    'obligations.remainingToPay': 'Remaining to Pay',
    'obligations.paymentAmount': 'Payment Amount',

    // Cash Flow
    'cashFlow.title': 'Expected Cash Flows',
    'cashFlow.add': 'Add Flow',
    'cashFlow.expectedIncome': 'Expected Income',
    'cashFlow.expectedExpenses': 'Expected Expenses',
    'cashFlow.netFlow': 'Net Flow',
    'cashFlow.type': 'Type',
    'cashFlow.description': 'Description',
    'cashFlow.amount': 'Amount',
    'cashFlow.expectedDate': 'Expected Date',
    'cashFlow.recurring': 'Recurring',
    'cashFlow.actions': 'Actions',
    'cashFlow.income': 'Income',
    'cashFlow.expense': 'Expense',
    'cashFlow.yes': 'Yes',
    'cashFlow.no': 'No',

    // Assets
    'assets.title': 'Asset Management',
    'assets.add': 'Add Asset',
    'assets.totalValue': 'Total Asset Value',
    'assets.typesCount': 'Asset Types Count',
    'assets.distribution': 'Assets by Type',
    'assets.name': 'Name',
    'assets.type': 'Type',
    'assets.value': 'Value',
    'assets.purchaseDate': 'Purchase Date',
    'assets.notes': 'Notes',
    'assets.actions': 'Actions',
    'assets.selectType': 'Select Type',
    'assets.confirmDelete': 'Confirm Delete',
    'assets.confirmDeleteDescription': 'Are you sure you want to delete this asset? This action cannot be undone.',

    // Settings
    'settings.title': 'Settings',
    'settings.categories': 'Categories',
    'settings.colors': 'Colors',
    'settings.manageCategories': 'Manage Categories',
    'settings.manageCategories.description': 'Add, edit and delete cost categories',
    'settings.categoryName': 'Category Name',
    'settings.enterCategoryName': 'Enter category name',
    'settings.color': 'Color',
    'settings.addCategory': 'Add',
    'settings.saveCategories': 'Save Categories',
    'settings.resetToDefault': 'Reset to Default',
    'settings.customizeColors': 'Customize Colors',
    'settings.customizeColors.description': 'Change page and card colors',
    'settings.primaryColor': 'Primary Color',
    'settings.backgroundColor': 'Background Color',
    'settings.cardColor': 'Card Color',
    'settings.textColor': 'Text Color',
    'settings.pageTitleColor': 'Page Title Color',
    'settings.cardTitleColor': 'Card Title Color',
    'settings.preview.pageTitle': 'Page Title',
    'settings.preview.cardTitle': 'Card Title',
    'settings.preview.sampleText': 'This is a sample text to preview the selected colors',
    'settings.preview.button': 'Sample Button',
    'settings.saveColors': 'Save Colors',

    // Common
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.add': 'Add',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.noData': 'No data available',
    'common.loading': 'Loading...',
    'common.error': 'An error occurred',
    'common.success': 'Success',
    'common.confirm': 'Confirm',
    'common.selectCategory': 'Select Category',

    // Auth
    'auth.subtitle': 'Project & Cost Management System',
    'auth.signIn': 'Sign In',
    'auth.signUp': 'Sign Up',
    'auth.phone': 'Phone Number',
    'auth.password': 'Password',
    'auth.username': 'Username',
    'auth.signInButton': 'Sign In',
    'auth.signUpButton': 'Create New Account',
    'auth.signingIn': 'Signing in...',
    'auth.signingUp': 'Creating account...',

    // Language
    'language': 'Language',
    'language.ar': 'العربية',
    'language.en': 'English',

    // Errors & Messages
    'error.fillAllFields': 'Please fill all fields',
    'error.loginRequired': 'Login required',
    'error.addFailed': 'Failed to add',
    'error.updateFailed': 'Failed to update',
    'error.deleteFailed': 'Failed to delete',
    'error.selectImage': 'Please select a valid image',
    'error.imageTooLarge': 'Image size must be less than 20MB',
    'error.analysisFailed': 'Failed to analyze image',
    'error.noDataInImage': 'No data found in image',
    'error.noItemsSelected': 'No items selected',
    'error.enterCategory': 'Please enter or select a category',
    'error.enterPaymentAmount': 'Please enter payment amount',
    'error.enterValidAmount': 'Please enter a valid amount',
    'error.enterCategoryName': 'Please enter category name',
    'success.added': 'Added successfully',
    'success.updated': 'Updated successfully',
    'success.deleted': 'Deleted successfully',
    'success.saved': 'Saved successfully',
    'success.categorySaved': 'Categories saved successfully',
    'success.colorsSaved': 'Colors saved successfully',
    'success.colorsReset': 'Colors reset to default',
    'success.categoriesReset': 'Categories reset to default',
    'success.costAdded': 'Cost added successfully',
    'success.projectNameSaved': 'Project name saved',
    'success.loggedOut': 'Logged out successfully',
    'success.paymentAdded': 'Payment added successfully',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('language');
    return (saved as Language) || 'ar';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('language', lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  const dir = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', language);
  }, [language, dir]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
