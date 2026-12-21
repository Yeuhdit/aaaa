// Shared idempotent seed data: categories, sub-categories, demo learner & lessons.
// Used by both the Memory adapter and the Prisma seed script.

export interface SeedSubCategory {
  name: string;
  slug: string;
}

export interface SeedCategory {
  name: string;
  slug: string;
  description: string;
  icon: string;
  subCategories: SeedSubCategory[];
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    name: 'מדעים',
    slug: 'science',
    description: 'פיזיקה, ביולוגיה, כימיה וחלל — העולם סביבנו ומעבר לו',
    icon: '🔬',
    subCategories: [
      { name: 'חלל', slug: 'space' },
      { name: 'פיזיקה', slug: 'physics' },
      { name: 'ביולוגיה', slug: 'biology' },
      { name: 'כימיה', slug: 'chemistry' },
    ],
  },
  {
    name: 'תכנות',
    slug: 'programming',
    description: 'שפות תכנות, אלגוריתמים ומסדי נתונים',
    icon: '💻',
    subCategories: [
      { name: 'Python', slug: 'python' },
      { name: 'JavaScript / TypeScript', slug: 'javascript-typescript' },
      { name: 'אלגוריתמים ומבני נתונים', slug: 'algorithms-data-structures' },
      { name: 'מסדי נתונים ו-SQL', slug: 'databases-sql' },
    ],
  },
  {
    name: 'מתמטיקה',
    slug: 'math',
    description: 'אלגברה, גיאומטריה, סטטיסטיקה וחדו"א',
    icon: '📐',
    subCategories: [
      { name: 'אלגברה', slug: 'algebra' },
      { name: 'גיאומטריה', slug: 'geometry' },
      { name: 'סטטיסטיקה והסתברות', slug: 'statistics-probability' },
      { name: 'חדו"א', slug: 'calculus' },
    ],
  },
  {
    name: 'אנגלית',
    slug: 'english',
    description: 'דקדוק, אוצר מילים והבנת הנקרא',
    icon: '📖',
    subCategories: [
      { name: 'דקדוק', slug: 'grammar' },
      { name: 'אוצר מילים', slug: 'vocabulary' },
      { name: 'הבנת הנקרא', slug: 'reading-comprehension' },
    ],
  },
  {
    name: 'היסטוריה כללית',
    slug: 'history',
    description: 'מהעת העתיקה ועד העת החדשה',
    icon: '🏛️',
    subCategories: [
      { name: 'העת העתיקה', slug: 'ancient' },
      { name: 'ימי הביניים', slug: 'middle-ages' },
      { name: 'העת החדשה', slug: 'modern' },
    ],
  },
  {
    name: 'כלכלה וחשבונאות',
    slug: 'economics-accounting',
    description: 'יסודות הכלכלה, הנהלת חשבונות וניתוח דוחות',
    icon: '📊',
    subCategories: [
      { name: 'יסודות הכלכלה', slug: 'economics-basics' },
      { name: 'הנהלת חשבונות', slug: 'accounting' },
      { name: 'ניתוח דוחות כספיים', slug: 'financial-statements' },
    ],
  },
];

export const DEMO_LEARNER = {
  name: 'ישראל ישראלי',
  phone: '0500000001',
};

export interface SeedLesson {
  categorySlug: string;
  subCategoryName: string;
  prompt: string;
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
  response: string;
}

const blackHolesLesson = `## מבוא קצר
חורים שחורים הם מהתופעות המרתקות ביותר ביקום. הם נוצרים כשכמות עצומה של חומר מתכווצת לנקודה קטנה במיוחד, וכוח המשיכה שלהם חזק כל כך שאפילו האור אינו מצליח להימלט מהם.

## הסבר מרכזי בחלקים
- **אופק האירועים (Event Horizon)**: הגבול שממנו אין דרך חזרה. מה שחוצה אותו — נשאב פנימה.
- **סינגולריות**: הנקודה המרכזית שבה הצפיפות אינסופית והחוקים המוכרים של הפיזיקה מפסיקים לתקף.
- **דיסק הצטברות**: חומר המסתחרר סביב החור השחור, מתחמם עד מיליוני מעלות ופולט קרינה.
- **קרינת הוקינג**: תופעה תאורטית שבה חורים שחורים פולטים קרינה חלשה ומאבדים מסה לאט מאוד.

## דוגמה מעשית
אם השמש שלנו (במקום להפוך לננס לבן בעתיד) הייתה מתכווצת לחור שחור, רדיוס שוורצשילד שלה היה כ-3 ק"מ בלבד — כל מסתה מרוכזת בתוך כדור קטן מעיר שלמה.

\`\`\`text
רדיוס שוורצשילד: R = 2GM/c²
לשמש: R ≈ 3 ק"מ
לכדור הארץ: R ≈ 9 מ"מ
\`\`\`

## סיכום ב-3 נקודות מפתח
1. חור שחור נוצר כאשר חומר רב מתכווץ לנפח זעיר ויוצר כבידה עצומה.
2. אופק האירועים הוא נקודת האל-חזור, והסינגולריות היא הליבה שבה הפיזיקה "נשברת".
3. למרות שמם, חורים שחורים אינם "שואבים" — הם פועלים כמו כל מסה אחרת בחלל.

## שאלות תרגול לבדיקה עצמית
1. **שאלה**: מהו אופק האירועים ומדוע הוא קריטי להבנת חורים שחורים? **רמז**: חשבו על מהירות המילוט.
2. **שאלה**: מדוע אנו "רואים" חורים שחורים דרך דיסק ההצטברות ולא דרך החור עצמו? **רמז**: קרינה תרמית.
3. **שאלה**: מה קורה לזמן ליד אופק האירועים לפי תורת היחסות? **רמז**: התחלבות זמן.`;

const recursionLesson = `## מבוא קצר
רקורסיה היא טכניקת תכנות שבה פונקציה קוראת לעצמה כדי לפתור בעיה על ידי חלוקתה לבעיות קטנות יותר מאותו סוג.

## הסבר מרכזי בחלקים
- **מקרה בסיס (Base Case)**: התנאי שמפסיק את הקריאות החוזרות — בליו הפונקציה תרוץ לנצח.
- **מקרה רקורסיבי**: הפונקציה קוראת לעצמה עם קלט "קטן" יותר, מתקרבת למקרה הבסיס.
- **מחסנית הקריאות**: כל קריאה נשמרת בזיכרון; עומק גדול מדי עלול לגרום ל-Stack Overflow.

## דוגמה מעשית
חישוב פקטוריאל בצורה רקורסיבית:

\`\`\`python
def factorial(n: int) -> int:
    if n <= 1:          # מקרה בסיס
        return 1
    return n * factorial(n - 1)  # מקרה רקורסיבי

print(factorial(5))  # 120
\`\`\`

## סיכום ב-3 נקודות מפתח
1. כל פונקציה רקורסיבית חייבת מקרה בסיס ברור.
2. כל קריאה חייבת להתקרב למקרה הבסיס.
3. רקורסיה אלגנטית אך לא תמיד יעילה — לפעמים לולאה פשוטה עדיפה.

## שאלות תרגול לבדיקה עצמית
1. **שאלה**: מה יקרה אם נשכח את מקרה הבסיס? **רמז**: חשבו על מחסנית הקריאות.
2. **שאלה**: המירו את factorial לגרסת לולאה. **רמז**: איטרציה פשוטה מ-1 עד n.`;

const derivativesLesson = `## מבוא קצר
נגזרת מודדת שינוי — היא אומרת באיזה קצב משתנה פונקציה בנקודה נתונה. זהו אחד הכלים המרכזיים בחדו"א.

## הסבר מרכזי בחלקים
- **הגדרה פורמלית**: הנגזרת היא גבול המנה של הפרשי הערכים כאשר המרווח שואף לאפס.
- **משמעות גיאומטרית**: שיפוע המשיק לגרף הפונקציה בנקודה.
- **כללי גזירה בסיסיים**: חוק הסכום, כלל המכפלה, כלל המנה וכלל השרשרת.

## דוגמה מעשית
\`\`\`text
f(x) = x²  ->  f'(x) = 2x
בנקודה x = 3 השיפוע הוא 6 — הפונקציה עולה בקצב של 6 יחידות.
\`\`\`

## סיכום ב-3 נקודות מפתח
1. נגזרת = קצב שינוי מיידי.
2. שיפוע חיובי = עלייה, שלילי = ירידה, אפס = נקודת קיצון אפשרית.
3. כלל השרשרת מאפשר לגזור פונקציות מורכבות.

## שאלות תרגול לבדיקה עצמית
1. **שאלה**: מצאו את הנגזרת של f(x) = 3x³. **רמז**: כלל החזקה.
2. **שאלה**: באיזו נקודה הנגזרת של x² מתאפסת? **רמז**: פתרו 2x = 0.`;

export const SEED_LESSONS: SeedLesson[] = [
  {
    categorySlug: 'science',
    subCategoryName: 'חלל',
    prompt: 'למד אותי על חורים שחורים',
    difficultyLevel: 'beginner',
    response: blackHolesLesson,
  },
  {
    categorySlug: 'programming',
    subCategoryName: 'אלגוריתמים ומבני נתונים',
    prompt: 'הסבר לי רקורסיה עם דוגמה בפייתון',
    difficultyLevel: 'intermediate',
    response: recursionLesson,
  },
  {
    categorySlug: 'math',
    subCategoryName: 'חדו"א',
    prompt: 'מה זו נגזרת ולמה זה חשוב?',
    difficultyLevel: 'beginner',
    response: derivativesLesson,
  },
];

export function slugifyHebrew(name: string, fallbackPrefix = 'item'): string {
  const heb = /[\u0590-\u05FF]/.test(name);
  const base = heb
    ? `${fallbackPrefix}-${Buffer.from(name, 'utf8').toString('hex').slice(0, 12)}`
    : name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
  return base || `${fallbackPrefix}-${Date.now()}`;
}
