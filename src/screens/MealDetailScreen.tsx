import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { Meal, addTodo, deleteMeal, updateMeal, toggleMealFavorite } from '../db/db-service';
import { ShoppingCart, Trash2, Edit, Heart, X, Save } from 'lucide-react-native';

export default function MealDetailScreen({ route, navigation }: any) {
  const [meal, setMeal] = useState<Meal>(route.params.meal);
  const db = useSQLiteContext();
  const [adding, setAdding] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Edit State
  const [editName, setEditName] = useState(meal.name);
  const [editCategory, setEditCategory] = useState(meal.category);
  const [editIngredients, setEditIngredients] = useState(meal.ingredients);
  const [editInstructions, setEditInstructions] = useState(meal.instructions);

  const handleAddToGroceries = async () => {
    if (!meal.ingredients) return;
    setAdding(true);

    const items = meal.ingredients.split(/,|\n/).map(i => i.trim()).filter(i => i.length > 0);

    for (const item of items) {
      await addTodo(db, {
        title: item,
        description: `From recipe: ${meal.name}`,
        category: 'Groceries',
        priority: 'Medium',
        due_date: new Date().toISOString().split('T')[0],
        is_recurring: 0,
        recurrence_pattern: '',
        progress: 0,
        reminder_minutes: 0
      });
    }

    setAdding(false);
    Alert.alert('Success', `Added ${items.length} items to your Grocery List.`, [
      { text: 'Go to List', onPress: () => navigation.navigate('Todos') },
      { text: 'OK' }
    ]);
  };

  const handleDelete = () => {
    Alert.alert('Delete Recipe', 'Are you sure you want to delete this recipe?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteMeal(db, meal.id);
          navigation.goBack();
        }
      }
    ]);
  };

  const handleToggleFavorite = async () => {
    await toggleMealFavorite(db, meal.id, meal.is_favorite);
    setMeal({ ...meal, is_favorite: meal.is_favorite ? 0 : 1 });
  };

  const handleUpdate = async () => {
    if (!editName.trim()) return;
    await updateMeal(db, meal.id, editName, editCategory, editIngredients, editInstructions);
    setMeal({ ...meal, name: editName, category: editCategory, ingredients: editIngredients, instructions: editInstructions });
    setShowEditModal(false);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.category}>{meal.category}</Text>
              <Text style={styles.title}>{meal.name}</Text>
            </View>
            <TouchableOpacity onPress={handleToggleFavorite} style={{ padding: 8 }}>
              <Heart size={28} color={meal.is_favorite ? '#e0245e' : '#ccc'} fill={meal.is_favorite ? '#e0245e' : 'none'} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.actionsBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setShowEditModal(true)}>
            <Edit size={20} color={colors.primary} />
            <Text style={styles.iconBtnText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleDelete}>
            <Trash2 size={20} color="#ff4444" />
            <Text style={[styles.iconBtnText, { color: '#ff4444' }]}>Delete</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          <Text style={styles.content}>
            {meal.ingredients ? meal.ingredients : 'No ingredients listed.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <Text style={styles.content}>
            {meal.instructions ? meal.instructions : 'No instructions listed.'}
          </Text>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.groceryBtn} onPress={handleAddToGroceries} disabled={adding}>
            <ShoppingCart color="#fff" size={24} />
            <Text style={styles.groceryBtnText}>{adding ? 'Adding...' : 'Add Ingredients to Shopping List'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal visible={showEditModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Recipe</Text>
            <TouchableOpacity onPress={() => setShowEditModal(false)}>
              <X size={24} color="#333" />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            <Text style={styles.label}>Name</Text>
            <TextInput style={styles.input} value={editName} onChangeText={setEditName} />

            <Text style={styles.label}>Category</Text>
            <View style={styles.optionRow}>
              {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.optionChip, editCategory === cat && styles.activeOptionChip]}
                  onPress={() => setEditCategory(cat)}
                >
                  <Text style={[styles.optionText, editCategory === cat && styles.activeOptionText]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Ingredients</Text>
            <TextInput
              style={[styles.input, { height: 100 }]}
              multiline
              value={editIngredients}
              onChangeText={setEditIngredients}
            />

            <Text style={styles.label}>Instructions</Text>
            <TextInput
              style={[styles.input, { height: 120 }]}
              multiline
              value={editInstructions}
              onChangeText={setEditInstructions}
            />

            <TouchableOpacity style={styles.saveBtn} onPress={handleUpdate}>
              <Save size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 24,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  category: {
    color: colors.secondary,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.primary,
  },
  section: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 12,
  },
  content: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
  },
  footer: {
    padding: 24,
    paddingTop: 0,
  },
  groceryBtn: {
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
    gap: 12,
  },
  groceryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  actionsBar: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  iconBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginLeft: 24,
    marginTop: 20,
    marginBottom: 8,
  },
  input: {
    marginHorizontal: 24,
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 12,
    fontSize: 16,
    color: '#333',
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginHorizontal: 24,
  },
  optionChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#eee',
    backgroundColor: '#fff',
  },
  activeOptionChip: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    color: '#666',
    fontWeight: '600',
  },
  activeOptionText: {
    color: '#fff',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    margin: 24,
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
