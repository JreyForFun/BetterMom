import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Share, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { Check, Share2, Trash2 } from 'lucide-react-native';
import { storage } from '../utils/storage';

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
      // Load hidden items
      const hiddenJson = await storage.getItem('hidden_grocery_items');
      const hiddenIds = hiddenJson ? JSON.parse(hiddenJson) : [];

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
        WHERE category = 'Groceries'
      `); // Removed is_completed filter to show all, but we can filter if needed. The request implies unifying.

      const groceryList: GroceryItem[] = [];

      // Add meal plan ingredients
      allIngredients.forEach(name => {
        const id = `mp_${name}`;
        if (!hiddenIds.includes(id)) {
          groceryList.push({
            id,
            name: name,
            checked: false,
            isManual: false
          });
        }
      });

      // Add manual todos
      todoResult.forEach(todo => {
        const id = `todo_${todo.id}`;
        // Verify todo isn't hidden? Manual todos are deleted via DB normally, but if we hide them they stay in DB but hidden.
        // Let's rely on DB deletion for manual todos.
        groceryList.push({
          id,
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
  };

  const handleDelete = async (item: GroceryItem) => {
    if (item.isManual && item.todoId) {
      // Delete from DB
      await db.runAsync('DELETE FROM todos WHERE id = ?', item.todoId);
    } else {
      // Hide locally
      const hiddenJson = await storage.getItem('hidden_grocery_items');
      const hiddenIds: string[] = hiddenJson ? JSON.parse(hiddenJson) : [];
      hiddenIds.push(item.id);
      await storage.setItem('hidden_grocery_items', JSON.stringify(hiddenIds));
    }
    setItems(prev => prev.filter(i => i.id !== item.id));
  };

  const handleShare = async () => {
    const listText = items
      .map(item => `${item.checked ? '[x]' : '[ ]'} ${item.name}`)
      .join('\n');
    await Share.share({ message: `My Grocery List:\n\n${listText}` });
  };

  const renderItem = ({ item }: { item: GroceryItem }) => (
    <View style={styles.itemRow}>
      <TouchableOpacity style={styles.itemContent} onPress={() => toggleItem(item)}>
        <View style={[styles.checkbox, item.checked && styles.checkedBox]}>
          {item.checked && <Check size={16} color="#fff" />}
        </View>
        <Text style={[styles.itemText, item.checked && styles.checkedText]}>{item.name}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
        <Trash2 size={20} color="#ff6b6b" />
      </TouchableOpacity>
    </View>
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
    paddingTop: 50,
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
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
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
  deleteBtn: {
    padding: 8,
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
