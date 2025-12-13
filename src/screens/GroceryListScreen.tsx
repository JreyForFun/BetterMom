import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Share } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { Check, Share2, Trash2 } from 'lucide-react-native';

interface GroceryItem {
  id: string; // unique ID based on name or todo_id
  name: string;
  checked: boolean;
  isManual?: boolean;
  todoId?: number;
}

export default function GroceryListScreen() {
  const db = useSQLiteContext();
  const [items, setItems] = useState<GroceryItem[]>([]);

  useEffect(() => {
    loadGroceries();
  }, []);

  const loadGroceries = async () => {
    try {
      // 1. Get ingredients from Meal Plans (next 7 days or all future)
      const today = new Date().toISOString().split('T')[0];
      const mealResult = await db.getAllAsync<{ ingredients: string }>(`
        SELECT m.ingredients 
        FROM meal_plans mp
        JOIN meals m ON mp.meal_id = m.id
        WHERE mp.date >= ?
      `, [today]);

      const allIngredients = new Set<string>();
      mealResult.forEach(row => {
        if (row.ingredients) {
          row.ingredients.split(/,|\n/).forEach(ing => {
            const trimmed = ing.trim();
            if (trimmed) allIngredients.add(trimmed);
          });
        }
      });

      // 2. Get manual Groceries from Todos
      const todoResult = await db.getAllAsync<{ id: number, title: string, is_completed: number }>(`
        SELECT id, title, is_completed 
        FROM todos 
        WHERE category = 'Groceries' AND is_completed = 0
      `);

      // 3. Merge lists
      // For meal plan ingredients, they are just names. We treat them as unchecked items unless we track them separately.
      // For this MVP, let's just show them.
      // A better approach: We display 'Meal Plan Items' and 'Manual Items' or merge by name.
      // Merging by name is tricky if todo status differs.
      // Let's just create a unified list. 
      // Note: 'GroceryItem' interface uses ID. For meal plan items, usage of name as ID is fragile if duplicates exist, but okay for MVP.

      const groceryList: GroceryItem[] = [];

      // Add meal plan ingredients
      allIngredients.forEach(name => {
        groceryList.push({
          id: `mp_${name}`,
          name: name,
          checked: false,
          isManual: false
        });
      });

      // Add manual todos
      todoResult.forEach(todo => {
        // Avoid duplicates if name matches? Maybe. 
        // For now, let's keep them separate or just push.
        groceryList.push({
          id: `todo_${todo.id}`,
          name: todo.title,
          checked: todo.is_completed === 1,
          isManual: true,
          todoId: todo.id
        });
      });

      groceryList.sort((a, b) => a.name.localeCompare(b.name));
      setItems(groceryList);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleItem = async (item: GroceryItem) => {
    // Optimistic update
    const newChecked = !item.checked;
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, checked: newChecked } : i));

    if (item.isManual && item.todoId) {
      // Update manual todo in DB
      await db.runAsync('UPDATE todos SET is_completed = ? WHERE id = ?', newChecked ? 1 : 0, item.todoId);
    }
    // For meal plan items, we don't persist state in this simple view (it resets on reload), 
    // unless we add a 'grocery_status' table. For MVP, ephemeral state is acceptable or we could simple not allow checking them off permanently?
    // Actually, users expect check off to work.
    // Solution: If checked, maybe add a 'completed' todo? 
    // For now, let's just keep local state for MP items.
  };

  const handleShare = async () => {
    const listText = items
      .map(item => `${item.checked ? '[x]' : '[ ]'} ${item.name}`)
      .join('\n');
    await Share.share({ message: `My Grocery List:\n\n${listText}` });
  };

  const renderItem = ({ item }: { item: GroceryItem }) => (
    <TouchableOpacity style={styles.itemRow} onPress={() => toggleItem(item)}>
      <View style={[styles.checkbox, item.checked && styles.checkedBox]}>
        {item.checked && <Check size={16} color="#fff" />}
      </View>
      <Text style={[styles.itemText, item.checked && styles.checkedText]}>{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Grocery List</Text>
          <Text style={styles.subtitle}>Generated from your meal plan</Text>
        </View>
        <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
          <Share2 size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No ingredients found.</Text>
          <Text style={styles.emptySub}>Plan some meals to generate your list!</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
  },
  shareBtn: {
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  list: {
    padding: 20,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedBox: {
    backgroundColor: colors.primary,
  },
  itemText: {
    fontSize: 16,
    color: '#333',
  },
  checkedText: {
    textDecorationLine: 'line-through',
    color: '#aaa',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#888',
    marginBottom: 8,
  },
  emptySub: {
    color: '#aaa',
    textAlign: 'center',
  },
});
