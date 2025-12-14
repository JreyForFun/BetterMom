import { type SQLiteDatabase } from 'expo-sqlite';

export async function initDatabase(db: SQLiteDatabase) {
  try {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      
      CREATE TABLE IF NOT EXISTS daily_tips (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        category TEXT, 
        title TEXT, 
        content TEXT, 
        is_favorite INTEGER DEFAULT 0, 
        date_shown TEXT
      );

      CREATE TABLE IF NOT EXISTS parenting_articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        category TEXT, 
        title TEXT, 
        content TEXT, 
        is_bookmarked INTEGER DEFAULT 0, 
        read_count INTEGER DEFAULT 0,
        is_read INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS quotes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        text TEXT, 
        author TEXT, 
        is_favorite INTEGER DEFAULT 0, 
        date_shown TEXT
      );

      CREATE TABLE IF NOT EXISTS meals (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        name TEXT, 
        category TEXT, 
        ingredients TEXT, 
        instructions TEXT, 
        is_favorite INTEGER DEFAULT 0, 
        is_custom INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS meal_plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        date TEXT, 
        meal_type TEXT, 
        meal_id INTEGER, 
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS schedule_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        title TEXT, 
        date TEXT, 
        start_time TEXT, 
        end_time TEXT, 
        category TEXT, 
        color TEXT, 
        is_recurring INTEGER DEFAULT 0, 
        recurrence_pattern TEXT,
        reminder_minutes INTEGER, 
        notes TEXT,
        created_at TEXT
      );

      CREATE TABLE IF NOT EXISTS todos (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        title TEXT, 
        description TEXT, 
        category TEXT, 
        priority TEXT, 
        due_date TEXT, 
        start_time TEXT,
        end_time TEXT,
        assignee TEXT, 
        progress INTEGER DEFAULT 0,
        reminder_minutes INTEGER DEFAULT 0,
        is_completed INTEGER DEFAULT 0, 
        is_recurring INTEGER DEFAULT 0, 
        recurrence_pattern TEXT, 
        created_at TEXT
      );

      CREATE TABLE IF NOT EXISTS todo_subtasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        todo_id INTEGER,
        title TEXT,
        is_completed INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS todo_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        title TEXT,
        description TEXT,
        category TEXT,
        priority TEXT,
        recurrence_pattern TEXT
      );

      CREATE TABLE IF NOT EXISTS notification_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        type TEXT, 
        enabled INTEGER DEFAULT 1, 
        time TEXT, 
        days_active TEXT
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        key TEXT UNIQUE, 
        value TEXT
      );
    `);

    // Backfill new columns if app was initialized before
    const alterStatements = [
      "ALTER TABLE todos ADD COLUMN start_time TEXT",
      "ALTER TABLE todos ADD COLUMN end_time TEXT",
      "ALTER TABLE todos ADD COLUMN assignee TEXT",
      "ALTER TABLE todos ADD COLUMN progress INTEGER DEFAULT 0",
      "ALTER TABLE todos ADD COLUMN reminder_minutes INTEGER DEFAULT 0",
      "ALTER TABLE schedule_events ADD COLUMN recurrence_pattern TEXT",
      "ALTER TABLE schedule_events ADD COLUMN created_at TEXT"
    ];
    for (const stmt of alterStatements) {
      try {
        await db.execAsync(stmt);
      } catch (e) {
        // ignore if column already exists
      }
    }
    try {
      await db.execAsync("CREATE TABLE IF NOT EXISTS todo_subtasks (id INTEGER PRIMARY KEY AUTOINCREMENT, todo_id INTEGER, title TEXT, is_completed INTEGER DEFAULT 0)");
    } catch { }
    try {
      await db.execAsync("CREATE TABLE IF NOT EXISTS todo_templates (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, title TEXT, description TEXT, category TEXT, priority TEXT, recurrence_pattern TEXT)");
    } catch { }
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

import { INITIAL_TIPS, INITIAL_QUOTES, INITIAL_ARTICLES, INITIAL_MEALS } from './initial-data';

export async function seedDatabase(db: SQLiteDatabase) {
  // Check if likely already seeded with the huge dataset
  const result = await db.getFirstAsync<{ count: number }>('SELECT count(*) as count FROM daily_tips');

  // If we have some tips but less than our new target (e.g. 25), assume it's the old dataset to be upgraded
  if (result && result.count > 0 && result.count < 25) {
    console.log('Upgrading database to full content set...');
    await db.runAsync('DELETE FROM daily_tips'); // Clear old small set to prevent duplicates
    await db.runAsync('DELETE FROM quotes');
  } else if (result && result.count >= 25) {
    // Already has the big dataset
    return;
  }

  console.log('Seeding database with massive content...');

  for (const tip of INITIAL_TIPS) {
    await db.runAsync('INSERT INTO daily_tips (category, title, content) VALUES (?, ?, ?)', tip.category, tip.title, tip.content);
  }

  for (const quote of INITIAL_QUOTES) {
    await db.runAsync('INSERT INTO quotes (text, author) VALUES (?, ?)', quote.text, quote.author);
  }

  for (const article of INITIAL_ARTICLES) {
    await db.runAsync('INSERT INTO parenting_articles (category, title, content) VALUES (?, ?, ?)', article.category, article.title, article.content);
  }

  for (const meal of INITIAL_MEALS) {
    await db.runAsync('INSERT INTO meals (name, category, ingredients, instructions, is_favorite, is_custom) VALUES (?, ?, ?, ?, 0, 0)', meal.name, meal.category, meal.ingredients, meal.instructions);
  }

  console.log('Database seeded successfully');
}

export interface DashboardData {
  tip: { category: string, title: string, content: string } | null;
  quote: { text: string, author: string } | null;
  events: any[];
  todoStats: { total: number, completed: number };
  meals: any[];
}

export async function getDashboardData(db: SQLiteDatabase): Promise<DashboardData> {
  const today = new Date().toISOString().split('T')[0];

  const tip = await db.getFirstAsync<{ category: string, title: string, content: string }>('SELECT * FROM daily_tips ORDER BY RANDOM() LIMIT 1');
  const quote = await db.getFirstAsync<{ text: string, author: string }>('SELECT * FROM quotes ORDER BY RANDOM() LIMIT 1');
  const events = await db.getAllAsync('SELECT * FROM schedule_events WHERE date = ? ORDER BY start_time LIMIT 3', today);
  const todoStats = await db.getFirstAsync<{ total: number, completed: number }>(
    'SELECT COUNT(*) as total, SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) as completed FROM todos'
  );
  const meals = await db.getAllAsync(`
        SELECT mp.*, m.name 
        FROM meal_plans mp 
        JOIN meals m ON mp.meal_id = m.id 
        WHERE mp.date = ?
    `, today);

  return {
    tip,
    quote,
    events,
    todoStats: todoStats || { total: 0, completed: 0 },
    meals
  };
}

export async function getDailyTips(db: SQLiteDatabase, category?: string, searchQuery?: string) {
  let query = 'SELECT * FROM daily_tips';
  const params: any[] = [];
  const conditions: string[] = [];

  if (category && category !== 'All') {
    if (category === 'Favorites') {
      conditions.push('is_favorite = 1');
    } else {
      conditions.push('category = ?');
      params.push(category);
    }
  }

  if (searchQuery) {
    conditions.push('(title LIKE ? OR content LIKE ?)');
    params.push(`%${searchQuery}%`, `%${searchQuery}%`);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY id DESC';

  return await db.getAllAsync(query, params);
}

export async function toggleTipFavorite(db: SQLiteDatabase, id: number, currentStatus: number) {
  await db.runAsync('UPDATE daily_tips SET is_favorite = ? WHERE id = ?', currentStatus === 1 ? 0 : 1, id);
}

// --- Meals & Planner ---

export interface Meal {
  id: number;
  name: string;
  category: string;
  ingredients: string;
  instructions: string;
  is_favorite: number;
  is_custom: number;
}

export interface MealPlanItem {
  id: number;
  date: string;
  meal_type: string; // 'Breakfast', 'Lunch', 'Dinner'
  meal_id: number | null;
  notes: string;
  meal_name?: string; // Joined column
}

export async function getMeals(db: SQLiteDatabase, category?: string, searchQuery?: string) {
  let query = 'SELECT * FROM meals';
  const params: any[] = [];
  const conditions: string[] = [];

  if (category && category !== 'All') {
    if (category === 'Favorites') {
      conditions.push('is_favorite = 1');
    } else {
      conditions.push('category = ?');
      params.push(category);
    }
  }

  if (searchQuery) {
    conditions.push('name LIKE ?');
    params.push(`%${searchQuery}%`);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY name';

  return await db.getAllAsync<Meal>(query, params);
}


export async function addMeal(db: SQLiteDatabase, name: string, category: string, ingredients: string, instructions: string) {
  await db.runAsync(
    'INSERT INTO meals (name, category, ingredients, instructions, is_favorite, is_custom) VALUES (?, ?, ?, ?, 0, 1)',
    name, category, ingredients, instructions
  );
}

export async function updateMeal(db: SQLiteDatabase, id: number, name: string, category: string, ingredients: string, instructions: string) {
  await db.runAsync(
    'UPDATE meals SET name = ?, category = ?, ingredients = ?, instructions = ? WHERE id = ?',
    name, category, ingredients, instructions, id
  );
}

export async function deleteMeal(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM meals WHERE id = ?', id);
}

export async function toggleMealFavorite(db: SQLiteDatabase, id: number, currentStatus: number) {
  await db.runAsync('UPDATE meals SET is_favorite = ? WHERE id = ?', currentStatus === 1 ? 0 : 1, id);
}

export async function getWeeklyPlan(db: SQLiteDatabase, startDate: string, endDate: string) {
  // startDate and endDate as YYYY-MM-DD
  return await db.getAllAsync<MealPlanItem>(`
      SELECT mp.*, m.name as meal_name 
      FROM meal_plans mp 
      LEFT JOIN meals m ON mp.meal_id = m.id 
      WHERE mp.date >= ? AND mp.date <= ?
  `, startDate, endDate);
}

export async function getMealPlanForDay(db: SQLiteDatabase, date: string) {
  return await db.getAllAsync<MealPlanItem>(`
      SELECT mp.*, m.name as meal_name 
      FROM meal_plans mp 
      LEFT JOIN meals m ON mp.meal_id = m.id 
      WHERE mp.date = ?
  `, date);
}

export async function updateMealPlan(db: SQLiteDatabase, date: string, mealType: string, mealId: number | null, notes: string) {
  // Check if exists
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM meal_plans WHERE date = ? AND meal_type = ?', date, mealType
  );

  if (existing) {
    await db.runAsync(
      'UPDATE meal_plans SET meal_id = ?, notes = ? WHERE id = ?',
      mealId, notes, existing.id
    );
  } else {
    await db.runAsync(
      'INSERT INTO meal_plans (date, meal_type, meal_id, notes) VALUES (?, ?, ?, ?)',
      date, mealType, mealId, notes
    );
  }
}

// --- Schedule ---

export interface ScheduleEvent {
  id: number;
  title: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  category: string;
  color: string;
  is_recurring: number;
  recurrence_pattern: string;
  reminder_minutes: number;
  notes: string;
  created_at: string;
}

export async function getEventsForDay(db: SQLiteDatabase, date: string) {
  return await db.getAllAsync<ScheduleEvent>(`
        SELECT * FROM schedule_events 
        WHERE date = ? 
        ORDER BY start_time
    `, date);
}

export async function addEvent(db: SQLiteDatabase, event: Omit<ScheduleEvent, 'id' | 'created_at'>) {
  const createdAt = new Date().toISOString();
  await db.runAsync(`
      INSERT INTO schedule_events (title, date, start_time, end_time, category, color, is_recurring, recurrence_pattern, reminder_minutes, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, event.title, event.date, event.start_time, event.end_time, event.category, event.color, event.is_recurring, event.recurrence_pattern, event.reminder_minutes, event.notes, createdAt);
}

export async function updateEvent(db: SQLiteDatabase, id: number, event: Partial<Omit<ScheduleEvent, 'id' | 'created_at'>>) {
  const updates: string[] = [];
  const values: any[] = [];

  if (event.title !== undefined) { updates.push('title = ?'); values.push(event.title); }
  if (event.date !== undefined) { updates.push('date = ?'); values.push(event.date); }
  if (event.start_time !== undefined) { updates.push('start_time = ?'); values.push(event.start_time); }
  if (event.end_time !== undefined) { updates.push('end_time = ?'); values.push(event.end_time); }
  if (event.category !== undefined) { updates.push('category = ?'); values.push(event.category); }
  if (event.color !== undefined) { updates.push('color = ?'); values.push(event.color); }
  if (event.is_recurring !== undefined) { updates.push('is_recurring = ?'); values.push(event.is_recurring); }
  if (event.recurrence_pattern !== undefined) { updates.push('recurrence_pattern = ?'); values.push(event.recurrence_pattern); }
  if (event.reminder_minutes !== undefined) { updates.push('reminder_minutes = ?'); values.push(event.reminder_minutes); }
  if (event.notes !== undefined) { updates.push('notes = ?'); values.push(event.notes); }

  if (updates.length > 0) {
    values.push(id);
    await db.runAsync(`UPDATE schedule_events SET ${updates.join(', ')} WHERE id = ?`, ...values);
  }
}

export async function deleteEvent(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM schedule_events WHERE id = ?', id);
}

// --- Todos ---

export interface Todo {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  due_date: string;
  start_time?: string;
  end_time?: string;
  assignee?: string;
  progress: number;
  reminder_minutes: number;
  is_completed: number;
  is_recurring: number;
  recurrence_pattern: string;
  created_at: string;
}

export interface TodoSubtask {
  id: number;
  todo_id: number;
  title: string;
  is_completed: number;
}

export async function getTodos(db: SQLiteDatabase, category?: string) {
  if (category && category !== 'All') {
    return await db.getAllAsync<Todo>('SELECT * FROM todos WHERE category = ? ORDER BY is_completed ASC, priority DESC', category);
  }
  return await db.getAllAsync<Todo>('SELECT * FROM todos ORDER BY is_completed ASC, priority DESC');
}

export async function addTodo(db: SQLiteDatabase, todo: Omit<Todo, 'id' | 'is_completed' | 'created_at'>) {
  const createdAt = new Date().toISOString();
  await db.runAsync(`
      INSERT INTO todos (title, description, category, priority, due_date, start_time, end_time, assignee, progress, reminder_minutes, is_completed, is_recurring, recurrence_pattern, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
  `,
    todo.title,
    todo.description ?? '',
    todo.category,
    todo.priority,
    todo.due_date,
    todo.start_time ?? '',
    todo.end_time ?? '',
    todo.assignee ?? '',
    todo.progress ?? 0,
    todo.reminder_minutes ?? 0,
    todo.is_recurring,
    todo.recurrence_pattern,
    createdAt
  );
  const row = await db.getFirstAsync<{ id: number }>('SELECT last_insert_rowid() as id');
  return row?.id ?? null;
}

export async function addSubtask(db: SQLiteDatabase, todoId: number, title: string) {
  await db.runAsync(`INSERT INTO todo_subtasks (todo_id, title, is_completed) VALUES (?, ?, 0)`, todoId, title);
}

export async function getSubtasks(db: SQLiteDatabase, todoId: number) {
  return await db.getAllAsync<TodoSubtask>('SELECT * FROM todo_subtasks WHERE todo_id = ? ORDER BY id', todoId);
}

export async function toggleSubtask(db: SQLiteDatabase, subtaskId: number, status: number) {
  const newStatus = status === 1 ? 0 : 1;
  await db.runAsync('UPDATE todo_subtasks SET is_completed = ? WHERE id = ?', newStatus, subtaskId);
}

export async function getAllSubtasks(db: SQLiteDatabase) {
  return await db.getAllAsync<TodoSubtask>('SELECT * FROM todo_subtasks ORDER BY todo_id, id');
}

export async function saveTemplate(db: SQLiteDatabase, template: { name: string; title: string; description: string; category: string; priority: string; recurrence_pattern: string; }) {
  await db.runAsync(
    `INSERT INTO todo_templates (name, title, description, category, priority, recurrence_pattern) VALUES (?, ?, ?, ?, ?, ?)`,
    template.name, template.title, template.description, template.category, template.priority, template.recurrence_pattern
  );
}

export async function getTemplates(db: SQLiteDatabase) {
  return await db.getAllAsync<{ id: number; name: string; title: string; description: string; category: string; priority: string; recurrence_pattern: string }>('SELECT * FROM todo_templates ORDER BY id DESC');
}

export async function toggleTodo(db: SQLiteDatabase, id: number, currentStatus: number) {
  const newStatus = currentStatus === 1 ? 0 : 1;
  await db.runAsync('UPDATE todos SET is_completed = ? WHERE id = ?', newStatus, id);

  // Handle Recurrence (Resurrect on completion)
  if (newStatus === 1) {
    const todo = await db.getFirstAsync<Todo>('SELECT * FROM todos WHERE id = ?', id);
    if (todo && todo.is_recurring === 1 && todo.recurrence_pattern !== 'None') {
      const today = new Date();
      const nextDate = new Date(today);

      if (todo.recurrence_pattern === 'Weekly') {
        nextDate.setDate(today.getDate() + 7);
      } else {
        // Default to Daily
        nextDate.setDate(today.getDate() + 1);
      }

      // Create next instance
      const nextDateStr = nextDate.toISOString().split('T')[0];
      await db.runAsync(`
        INSERT INTO todos (title, description, category, priority, due_date, is_completed, is_recurring, recurrence_pattern, created_at)
        VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?)
      `, todo.title, todo.description, todo.category, todo.priority, nextDateStr, todo.recurrence_pattern, new Date().toISOString());
    }
  }
}

export async function deleteTodo(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM todos WHERE id = ?', id);
}

// --- Quotes ---

export interface Quote {
  id: number;
  text: string;
  author: string;
  is_favorite: number;
  date_shown: string;
}

export async function getQuotes(db: SQLiteDatabase, searchQuery?: string) {
  let query = 'SELECT * FROM quotes';
  const params: any[] = [];

  if (searchQuery) {
    query += ' WHERE text LIKE ? OR author LIKE ?';
    params.push(`%${searchQuery}%`, `%${searchQuery}%`);
  }

  query += ' ORDER BY is_favorite DESC, id DESC';
  return await db.getAllAsync<Quote>(query, params);
}

export async function toggleQuoteFavorite(db: SQLiteDatabase, id: number, currentStatus: number) {
  await db.runAsync('UPDATE quotes SET is_favorite = ? WHERE id = ?', currentStatus === 1 ? 0 : 1, id);
}

export async function addQuote(db: SQLiteDatabase, text: string, author: string) {
  await db.runAsync('INSERT INTO quotes (text, author) VALUES (?, ?)', text, author);
}

// --- Parenting Articles ---

export interface Article {
  id: number;
  category: string;
  title: string;
  content: string;
  is_bookmarked: number;
  read_count: number;
  is_read: number;
}

export async function getArticles(db: SQLiteDatabase, category: string = 'All') {
  if (category && category !== 'All') {
    return await db.getAllAsync<Article>('SELECT * FROM parenting_articles WHERE category = ? ORDER BY title', category);
  }
  return await db.getAllAsync<Article>('SELECT * FROM parenting_articles ORDER BY title');
}

export async function toggleArticleBookmark(db: SQLiteDatabase, id: number, currentStatus: number) {
  await db.runAsync('UPDATE parenting_articles SET is_bookmarked = ? WHERE id = ?', currentStatus === 1 ? 0 : 1, id);
}

export async function toggleArticleRead(db: SQLiteDatabase, id: number, currentStatus: number) {
  await db.runAsync('UPDATE parenting_articles SET is_read = ? WHERE id = ?', currentStatus === 1 ? 0 : 1, id);
}

// --- App Settings ---

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const result = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', key);
  return result ? result.value : null;
}

export async function saveSetting(db: SQLiteDatabase, key: string, value: string) {
  const existing = await getSetting(db, key);
  if (existing !== null) {
    await db.runAsync('UPDATE app_settings SET value = ? WHERE key = ?', value, key);
  } else {
    await db.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', key, value);
  }
}
