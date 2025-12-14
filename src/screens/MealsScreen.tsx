import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Modal, TextInput, Share } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { getMeals, getWeeklyPlan, updateMealPlan, addMeal, type Meal, type MealPlanItem } from '../db/db-service';
import { Plus, ChevronLeft, ChevronRight, X, Share2, Trash2, ShoppingBag, Search } from 'lucide-react-native';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner'];
const MEAL_CATEGORIES = ['All', 'Favorites', 'Breakfast', 'Lunch', 'Dinner', 'Snack'];

export default function MealsScreen({ navigation }: any) {
  const db = useSQLiteContext();
  const [activeTab, setActiveTab] = useState<'Planner' | 'List'>('Planner');
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week
  const [weekDates, setWeekDates] = useState<Date[]>([]);
  const [planItems, setPlanItems] = useState<MealPlanItem[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Selection logic for planning
  const [selectedSlot, setSelectedSlot] = useState<{ date: string, type: string } | null>(null);
  const [showMealSelector, setShowMealSelector] = useState(false);

  // Add Meal Logic
  const [showAddMealModal, setShowAddMealModal] = useState(false);
  const [newMeal, setNewMeal] = useState({ name: '', category: 'Dinner', ingredients: '', instructions: '' });
  const [ingredientInput, setIngredientInput] = useState('');
  const [ingredientsList, setIngredientsList] = useState<string[]>([]);
  const [selectorSearchQuery, setSelectorSearchQuery] = useState('');
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  const handleAddNewMeal = async () => {
    if (!newMeal.name.trim()) return;
    const finalIngredients = ingredientsList.length > 0 ? ingredientsList.join('\n') : newMeal.ingredients;
    await addMeal(db, newMeal.name, newMeal.category, finalIngredients, newMeal.instructions);
    setShowAddMealModal(false);
    resetForm();
    fetchMeals();
  };

  const resetForm = () => {
    setNewMeal({ name: '', category: 'Dinner', ingredients: '', instructions: '' });
    setIngredientsList([]);
    setIngredientInput('');
    setIsCustomCategory(false);
  };

  const handleRemoveMeal = async (date: Date, type: string) => {
    const dStr = date.toISOString().split('T')[0];
    await updateMealPlan(db, dStr, type, null, '');
    fetchPlan();
  };

  // Generate dates for the displayed week
  useEffect(() => {
    const today = new Date();
    const currentDay = today.getDay(); // 0 is Sunday
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - currentDay + (weekOffset * 7));

    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      dates.push(d);
    }
    setWeekDates(dates);
  }, [weekOffset]);

  const fetchPlan = useCallback(async () => {
    if (weekDates.length === 0) return;
    const start = weekDates[0].toISOString().split('T')[0];
    const end = weekDates[6].toISOString().split('T')[0];
    const items = await getWeeklyPlan(db, start, end);
    setPlanItems(items);
  }, [db, weekDates]);

  const fetchMeals = useCallback(async () => {
    const allMeals = await getMeals(db, selectedCategory, searchQuery);
    setMeals(allMeals);
  }, [db, selectedCategory, searchQuery]);

  useEffect(() => {
    if (activeTab === 'Planner') fetchPlan();
    fetchMeals(); // Always fetch list for selector
  }, [fetchPlan, fetchMeals, activeTab]);

  const handleSlotPress = (date: Date, type: string) => {
    setSelectedSlot({ date: date.toISOString().split('T')[0], type });
    setShowMealSelector(true);
  };

  const handleSelectMeal = async (meal: Meal) => {
    if (selectedSlot) {
      await updateMealPlan(db, selectedSlot.date, selectedSlot.type, meal.id, '');
      setShowMealSelector(false);
      fetchPlan();
    }
  };

  const handleExportPlan = () => {
    if (planItems.length === 0) {
      alert('No meals planned for this week to export.');
      return;
    }

    let message = 'My Weekly Meal Plan:\n\n';
    // Group by Day
    const days = new Set(planItems.map(i => i.date));
    Array.from(days).sort().forEach(dateStr => {
      const date = new Date(dateStr);
      const dayName = DAYS[date.getDay()];
      message += `${dayName} (${date.getMonth() + 1}/${date.getDate()}):\n`;
      const items = planItems.filter(i => i.date === dateStr);
      items.forEach(item => {
        message += `  ${item.meal_type}: ${item.meal_name}\n`;
      });
      message += '\n';
    });

    Share.share({ message });
  };

  const formattedDate = (d: Date) => d.toISOString().split('T')[0];

  const getMealForSlot = (date: Date, type: string) => {
    const dStr = formattedDate(date);
    return planItems.find(p => p.date === dStr && p.meal_type === type);
  };

  const renderPlanner = () => (
    <ScrollView contentContainerStyle={styles.plannerContent}>
      <View style={styles.weekControls}>
        <TouchableOpacity onPress={() => setWeekOffset(prev => prev - 1)}>
          <ChevronLeft color={colors.primary} size={24} />
        </TouchableOpacity>
        <Text style={styles.weekTitle}>
          {weekDates.length > 0 && `${weekDates[0].toLocaleDateString()} - ${weekDates[6].toLocaleDateString()}`}
        </Text>
        <TouchableOpacity onPress={() => setWeekOffset(prev => prev + 1)}>
          <ChevronRight color={colors.primary} size={24} />
        </TouchableOpacity>

        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity onPress={() => navigation.navigate('GroceryList')} style={styles.headerExportAction}>
            <ShoppingBag color={colors.primary} size={20} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleExportPlan} style={styles.headerExportAction}>
            <Share2 color={colors.primary} size={20} />
          </TouchableOpacity>
        </View>
      </View>

      {weekDates.map((date, index) => (
        <View key={index} style={styles.dayRow}>
          <View style={styles.dayHeader}>
            <Text style={styles.dayName}>{DAYS[date.getDay()]}</Text>
            <Text style={styles.dayDate}>{date.getDate()}</Text>
          </View>
          <View style={styles.daySlots}>
            {MEAL_TYPES.map(type => {
              const item = getMealForSlot(date, type);
              return (
                <TouchableOpacity
                  key={type}
                  style={[styles.mealSlot, item ? styles.filledSlot : styles.emptySlot]}
                  onPress={() => handleSlotPress(date, type)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.slotLabel}>{type}</Text>
                    <Text style={item ? styles.mealName : styles.addText} numberOfLines={1}>
                      {item ? item.meal_name : '+ Add'}
                    </Text>
                  </View>
                  {item && item.meal_id && (
                    <TouchableOpacity
                      style={styles.removeSlotBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRemoveMeal(date, type);
                      }}
                    >
                      <X size={14} color="#999" />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const renderMealList = () => (
    <View style={{ flex: 1 }}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Search size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search recipes..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <X size={18} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {/* Categories */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {MEAL_CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.filterChip, selectedCategory === cat && styles.activeFilterChip]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.filterText, selectedCategory === cat && styles.activeFilterText]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={meals}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No recipes found matching your search.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.mealCard} onPress={() => navigation.navigate('MealDetail', { meal: item })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardCategory}>{item.category}</Text>
              </View>
              {item.is_favorite === 1 && (
                <View style={[styles.categoryChip, { backgroundColor: '#ffe5e5', marginLeft: 8 }]}>
                  <Text style={{ fontSize: 10, color: '#d9534f' }}>♥</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'Planner' && styles.activeTab]}
          onPress={() => setActiveTab('Planner')}
        >
          <Text style={[styles.tabText, activeTab === 'Planner' && styles.activeTabText]}>Weekly Plan</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'List' && styles.activeTab]}
          onPress={() => setActiveTab('List')}
        >
          <Text style={[styles.tabText, activeTab === 'List' && styles.activeTabText]}>My Recipes</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'Planner' ? renderPlanner() : renderMealList()}

      {/* Floating Action Button for List Mode */}
      {activeTab === 'List' && (
        <TouchableOpacity style={styles.fab} onPress={() => setShowAddMealModal(true)}>
          <Plus color="#fff" size={24} />
        </TouchableOpacity>
      )}

      {/* Meal Selector Modal */}
      <Modal visible={showMealSelector} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Meal</Text>
            <TouchableOpacity onPress={() => setShowMealSelector(false)}>
              <X color="#333" size={24} />
            </TouchableOpacity>
          </View>
          <View style={styles.searchContainer}>
            <Search size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search meals..."
              value={selectorSearchQuery}
              onChangeText={setSelectorSearchQuery}
            />
          </View>
          <FlatList
            data={meals.filter(m => m.name.toLowerCase().includes(selectorSearchQuery.toLowerCase()))}
            keyExtractor={item => item.id.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.modalItem} onPress={() => handleSelectMeal(item)}>
                <Text style={styles.modalItemText}>{item.name}</Text>
                <Text style={styles.modalItemSub}>{item.category}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>


      {/* Add Meal Modal */}
      <Modal visible={showAddMealModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Recipe</Text>
              <TouchableOpacity onPress={() => setShowAddMealModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Text style={styles.label}>Recipe Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Spaghetti Bolognese"
                value={newMeal.name}
                onChangeText={(text) => setNewMeal({ ...newMeal, name: text })}
              />

              <Text style={styles.label}>Category</Text>
              <View style={styles.optionRow}>
                {['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Custom'].map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.optionChip, (newMeal.category === cat || (cat === 'Custom' && isCustomCategory)) && styles.activeOptionChip]}
                    onPress={() => {
                      if (cat === 'Custom') {
                        setIsCustomCategory(true);
                        setNewMeal({ ...newMeal, category: '' });
                      } else {
                        setIsCustomCategory(false);
                        setNewMeal({ ...newMeal, category: cat });
                      }
                    }}
                  >
                    <Text style={[styles.optionText, (newMeal.category === cat || (cat === 'Custom' && isCustomCategory)) && styles.activeOptionText]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {isCustomCategory && (
                <TextInput
                  style={[styles.input, { marginTop: -8 }]}
                  placeholder="Enter custom category"
                  value={newMeal.category}
                  onChangeText={(text) => setNewMeal({ ...newMeal, category: text })}
                />
              )}

              <Text style={styles.label}>Ingredients</Text>
              <View style={styles.ingredientInputRow}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Add ingredient"
                  value={ingredientInput}
                  onChangeText={setIngredientInput}
                  onSubmitEditing={() => {
                    if (ingredientInput.trim()) {
                      setIngredientsList(prev => [...prev, ingredientInput.trim()]);
                      setIngredientInput('');
                    }
                  }}
                />
                <TouchableOpacity
                  style={[styles.optionChip, { marginLeft: 8, marginBottom: 0, paddingHorizontal: 12, backgroundColor: colors.secondary }]}
                  onPress={() => {
                    if (ingredientInput.trim()) {
                      setIngredientsList(prev => [...prev, ingredientInput.trim()]);
                      setIngredientInput('');
                    }
                  }}
                >
                  <Plus size={20} color="#fff" />
                </TouchableOpacity>
              </View>
              <View style={styles.ingredientsList}>
                {ingredientsList.map((ing, idx) => (
                  <View key={idx} style={styles.ingredientChip}>
                    <Text style={styles.ingredientText}>{ing}</Text>
                    <TouchableOpacity onPress={() => setIngredientsList(prev => prev.filter((_, i) => i !== idx))}>
                      <X size={14} color="#666" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <Text style={styles.label}>Instructions</Text>
              <TextInput
                style={[styles.input, { height: 100 }]}
                placeholder="Step by step instructions..."
                multiline
                value={newMeal.instructions}
                onChangeText={(text) => setNewMeal({ ...newMeal, instructions: text })}
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleAddNewMeal}>
                <Text style={styles.saveBtnText}>Save Recipe</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingTop: 50,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    height: 50,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  filterContainer: {
    marginBottom: 8,
  },
  filterScroll: {
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#e9ecef',
  },
  activeFilterChip: {
    backgroundColor: colors.primary,
  },
  filterText: {
    color: '#666',
    fontWeight: '600',
  },
  activeFilterText: {
    color: '#fff',
  },
  emptyState: {
    alignItems: 'center',
    padding: 20,
    marginTop: 20,
  },
  emptyText: {
    color: '#888',
  },
  categoryChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#e9ecef',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tabText: {
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: colors.primary,
  },
  plannerContent: {
    paddingBottom: 40,
  },
  weekControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  weekTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  headerExportAction: {
    padding: 8,
  },
  dayRow: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  dayHeader: {
    width: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  dayName: {
    fontSize: 12,
    color: '#888',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dayDate: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
  },
  daySlots: {
    flex: 1,
    gap: 8,
  },
  mealSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  emptySlot: {
    borderColor: '#e9ecef',
    backgroundColor: '#fff',
    borderStyle: 'dashed',
  },
  filledSlot: {
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  slotLabel: {
    fontSize: 12,
    color: '#888',
    width: 60,
  },
  addText: {
    color: colors.secondary,
    fontWeight: '600',
  },
  mealName: {
    color: colors.primary,
    fontWeight: '600',
    flex: 1,
  },
  mealCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  cardCategory: {
    color: '#888',
    fontSize: 14,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  modalItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  modalItemText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  modalItemSub: {
    color: '#888',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    height: '80%',
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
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
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  removeSlotBtn: {
    padding: 4,
  },
  ingredientInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ingredientsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  ingredientChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e9ecef',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
  },
  ingredientText: {
    color: '#333',
    fontSize: 14,
  },
});
