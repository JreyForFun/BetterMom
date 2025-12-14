import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, ScrollView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { getTodos, addTodo, toggleTodo, deleteTodo, type Todo, addSubtask, getAllSubtasks, toggleSubtask, getTemplates, saveTemplate, type TodoSubtask } from '../db/db-service';
import { Plus, Trash2, CheckCircle, Circle, AlertCircle, ListFilter, X, Calendar as CalendarIcon, User, Clock, Layers, Save, Bell } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import { scheduleTodoNotification } from '../utils/notifications';

export interface NotificationData extends Record<string, unknown> {
  todoId: number;
  title: string;
  body: string;
}

// Configure notifications handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const CATEGORIES = ['All', 'Groceries', 'Chores', 'School', 'Errands', 'Personal'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const PRIORITY_FILTERS = ['All', ...PRIORITIES];
const SORT_OPTIONS = ['Priority', 'Due Date'];
const REMINDER_OPTIONS = [
  { label: 'No reminder', value: 0 },
  { label: '5 minutes before', value: 5 },
  { label: '15 minutes before', value: 15 },
  { label: '30 minutes before', value: 30 },
  { label: '1 hour before', value: 60 },
  { label: '1 day before', value: 1440 },
];

export default function TodosScreen() {
  const db = useSQLiteContext();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPriority, setSelectedPriority] = useState('All');
  const [sortMode, setSortMode] = useState<'Priority' | 'Due Date'>('Priority');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [templates, setTemplates] = useState<{ id: number; name: string; title: string; description: string; category: string; priority: string; recurrence_pattern: string }[]>([]);
  const [subtasks, setSubtasks] = useState<TodoSubtask[]>([]);

  // Form
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[1]); // Default to Chores
  const [priority, setPriority] = useState('Medium');
  const [recurrence, setRecurrence] = useState('None');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notificationId, setNotificationId] = useState<string | null>(null);
  const [assignee, setAssignee] = useState('');
  const [progress, setProgress] = useState('0');
  const [reminderMinutes, setReminderMinutes] = useState(0);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [pendingSubtasks, setPendingSubtasks] = useState<string[]>([]);
  const [templateName, setTemplateName] = useState('');

  const fetchTodos = useCallback(async () => {
    const data = await getTodos(db, selectedCategory);
    const prioritized = selectedPriority === 'All' ? data : data.filter(t => t.priority === selectedPriority);
    const sorted = [...prioritized].sort((a, b) => {
      if (sortMode === 'Priority') {
        const order = { High: 0, Medium: 1, Low: 2 } as any;
        return (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
      }
      // Due date sort
      return a.due_date.localeCompare(b.due_date);
    });
    setTodos(sorted);
  }, [db, selectedCategory, selectedPriority, sortMode]);

  const fetchSubtasks = useCallback(async () => {
    const data = await getAllSubtasks(db);
    setSubtasks(data);
  }, [db]);

  const fetchTemplates = useCallback(async () => {
    const list = await getTemplates(db);
    setTemplates(list);
  }, [db]);

  useEffect(() => {
    fetchTodos();
    fetchTemplates();
    fetchSubtasks();

    // Request notification permissions
    const requestNotificationPermission = async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Notification permission not granted');
      }
    };
    requestNotificationPermission();

    // Handle notification response when app is in foreground
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data as NotificationData;
      // Handle notification tap, e.g., navigate to the task
      console.log('Notification tapped:', data);
    });

    return () => {
      subscription.remove();
    };
  }, [fetchTodos, fetchTemplates, fetchSubtasks]);




  const handleAddTodo = async () => {
    if (!title.trim()) return;

    try {
      const todoId = await addTodo(db, {
        title,
        description: desc,
        category: newCategory,
        priority: priority as 'High' | 'Medium' | 'Low',
        due_date: dueDate,
        start_time: startTime,
        end_time: endTime,
        assignee,
        progress: Number(progress) || 0,
        reminder_minutes: reminderMinutes,
        is_recurring: recurrence !== 'None' ? 1 : 0,
        recurrence_pattern: recurrence !== 'None' ? recurrence : '',
      });

      // Ensure todoId is valid before proceeding
      if (!todoId) {
        console.error('Failed to create todo');
        return;
      }

      // Schedule notification if reminder is set
      if (reminderMinutes > 0) {
        const notificationId = await scheduleTodoNotification(todoId, title, dueDate, reminderMinutes);
        if (notificationId) {
          setNotificationId(notificationId);
        }
      }

      // Add subtasks if any
      if (pendingSubtasks.length > 0) {
        for (const subtaskTitle of pendingSubtasks) {
          await addSubtask(db, todoId, subtaskTitle);
        }
      }

      setShowAddModal(false);
      resetForm();
      fetchTodos();
    } catch (error) {
      console.error('Error adding todo:', error);
    }
  };

  const handleToggle = async (id: number, status: number) => {
    await toggleTodo(db, id, status);
    fetchTodos();
    fetchSubtasks();
  };

  const handleDelete = async (id: number) => {
    await deleteTodo(db, id);
    fetchTodos();
  };

  const renderItem = ({ item }: { item: Todo }) => (
    <View style={[styles.card, item.is_completed === 1 && styles.completedCard]}>
      <TouchableOpacity onPress={() => handleToggle(item.id, item.is_completed)}>
        {item.is_completed === 1 ? (
          <CheckCircle color={colors.primary} size={24} />
        ) : (
          <Circle color={colors.secondary} size={24} />
        )}
      </TouchableOpacity>

      <View style={styles.cardContent}>
        <Text style={[styles.title, item.is_completed === 1 && styles.completedText]}>{item.title}</Text>
        {item.description ? (
          <Text style={styles.desc}>{item.description}</Text>
        ) : null}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <CalendarIcon size={14} color="#888" />
            <Text style={styles.metaText}>{item.due_date}</Text>
          </View>
          {item.start_time ? (
            <View style={styles.metaItem}>
              <Clock size={14} color="#888" />
              <Text style={styles.metaText}>{item.start_time}{item.end_time ? ` - ${item.end_time}` : ''}</Text>
            </View>
          ) : null}
          {item.assignee ? (
            <View style={styles.metaItem}>
              <User size={14} color="#888" />
              <Text style={styles.metaText}>{item.assignee}</Text>
            </View>
          ) : null}
          {item.reminder_minutes && item.reminder_minutes > 0 ? (
            <View style={styles.metaItem}>
              <Clock size={14} color="#888" />
              <Text style={styles.metaText}>Reminder: {item.reminder_minutes}m</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.progressRow}>
          <View style={[styles.progressBar, { width: `${item.is_completed === 1 ? 100 : Math.min(Math.max(item.progress ?? 0, 0), 100)}%` }]} />
          <Text style={styles.progressText}>{item.is_completed === 1 ? 100 : Math.min(Math.max(item.progress ?? 0, 0), 100)}%</Text>
        </View>
        <View style={styles.tags}>
          <View style={[styles.tag, { backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee' }]}>
            <Text style={styles.tagText}>{item.category}</Text>
          </View>
          {item.priority === 'High' && (
            <View style={[styles.tag, { backgroundColor: '#ffe5e5' }]}>
              <Text style={[styles.tagText, { color: '#d9534f' }]}>High Priority</Text>
            </View>
          )}
          {item.priority === 'Medium' && (
            <View style={[styles.tag, { backgroundColor: '#fff7e6' }]}>
              <Text style={[styles.tagText, { color: '#e09b00' }]}>Medium</Text>
            </View>
          )}
          {item.priority === 'Low' && (
            <View style={[styles.tag, { backgroundColor: '#e8f5e9' }]}>
              <Text style={[styles.tagText, { color: '#2e7d32' }]}>Low</Text>
            </View>
          )}
        </View>
        {/* Subtasks */}
        {subtasks.filter(st => st.todo_id === item.id).length > 0 && (
          <View style={styles.subtaskContainer}>
            {subtasks.filter(st => st.todo_id === item.id).map(st => (
              <TouchableOpacity key={st.id} style={styles.subtaskRow} onPress={async () => {
                await toggleSubtask(db, st.id, st.is_completed);
                fetchTodos();
                fetchSubtasks();
              }}>
                {st.is_completed === 1 ? (
                  <CheckCircle size={16} color={colors.primary} />
                ) : (
                  <Circle size={16} color={colors.secondary} />
                )}
                <Text style={[styles.subtaskText, st.is_completed === 1 && styles.completedText]}>{st.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
        <Trash2 size={18} color="#ff6b6b" />
      </TouchableOpacity>
    </View>
  );

  const resetForm = () => {
    const now = new Date();
    setTitle('');
    setDesc('');
    setNewCategory(CATEGORIES[1]);
    setPriority('Medium');
    setRecurrence('None');
    setDueDate(now.toISOString().split('T')[0]);
    setSelectedDate(now);
    setSelectedTime(now);
    setStartTime('');
    setEndTime('');
    setAssignee('');
    setProgress('0');
    setReminderMinutes(0);
    setPendingSubtasks([]);
    setNewSubtaskTitle('');
    setTemplateName('');
    setShowDatePicker(false);
    setShowTimePicker(false);
  };

  return (
    <View style={styles.container}>
      {/* Category Filter */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.filterChip, selectedCategory === cat && styles.activeFilterChip]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.filterText, selectedCategory === cat && styles.activeFilterText]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {PRIORITY_FILTERS.map(p => (
            <TouchableOpacity
              key={p}
              style={[styles.filterChip, selectedPriority === p && styles.activeFilterChip]}
              onPress={() => setSelectedPriority(p)}
            >
              <Text style={[styles.filterText, selectedPriority === p && styles.activeFilterText]}>{p} Priority</Text>
            </TouchableOpacity>
          ))}
          {SORT_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt}
              style={[styles.filterChip, sortMode === opt && styles.activeFilterChip]}
              onPress={() => setSortMode(opt as any)}
            >
              <Text style={[styles.filterText, sortMode === opt && styles.activeFilterText]}>Sort: {opt}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={todos}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.list}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <ListFilter size={48} color="#ddd" />
            <Text style={styles.emptyText}>No tasks found</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => setShowAddModal(true)}>
        <Plus color="#fff" size={24} />
      </TouchableOpacity>

      {/* Add Task Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Task</Text>
              <TouchableOpacity onPress={() => {
                setShowAddModal(false);
                resetForm();
              }}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <Text style={styles.label}>Title</Text>
              <TextInput
                style={styles.input}
                placeholder="What needs to be done?"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                placeholder="Details..."
                value={desc}
                onChangeText={setDesc}
                multiline
              />

              <Text style={styles.label}>Due Date & Time</Text>
              <View style={styles.dateTimeContainer}>
                <TouchableOpacity
                  style={[styles.dateTimeButton, { flex: 1, marginRight: 5 }]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <CalendarIcon size={18} color="#666" />
                  <Text style={styles.dateTimeText}>
                    {new Date(dueDate).toLocaleDateString()}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.dateTimeButton, { flex: 1, marginLeft: 5 }]}
                  onPress={() => setShowTimePicker(true)}
                >
                  <Clock size={18} color="#666" />
                  <Text style={styles.dateTimeText}>
                    {startTime || 'Set time'}
                  </Text>
                </TouchableOpacity>
              </View>

              {showDatePicker && (
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, date) => {
                    setShowDatePicker(Platform.OS === 'ios');
                    if (date) {
                      setSelectedDate(date);
                      setDueDate(date.toISOString().split('T')[0]);
                    }
                  }}
                  minimumDate={new Date()}
                />
              )}

              {showTimePicker && (
                <DateTimePicker
                  value={selectedTime}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, time) => {
                    setShowTimePicker(Platform.OS === 'ios');
                    if (time) {
                      setSelectedTime(time);
                      const hours = time.getHours().toString().padStart(2, '0');
                      const minutes = time.getMinutes().toString().padStart(2, '0');
                      const timeString = `${hours}:${minutes}`;
                      setStartTime(timeString);
                      // Set end time 1 hour after start time by default
                      const endTime = new Date(time);
                      endTime.setHours(endTime.getHours() + 1);
                      setEndTime(
                        `${endTime.getHours().toString().padStart(2, '0')}:${endTime.getMinutes().toString().padStart(2, '0')}`
                      );
                    }
                  }}
                />
              )}

              <Text style={styles.label}>Category</Text>
              <View style={styles.optionRow}>
                {CATEGORIES.slice(1).map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.optionChip, newCategory === cat && styles.activeOptionChip]}
                    onPress={() => setNewCategory(cat)}
                  >
                    <Text style={[styles.optionText, newCategory === cat && styles.activeOptionText]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Priority</Text>
              <View style={styles.optionRow}>
                {PRIORITIES.map(p => (
                  <TouchableOpacity
                    key={p}
                    style={[styles.optionChip, priority === p && styles.activeOptionChip]}
                    onPress={() => setPriority(p)}
                  >
                    <Text style={[styles.optionText, priority === p && styles.activeOptionText]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Assignee (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Alex"
                value={assignee}
                onChangeText={setAssignee}
              />

              <Text style={styles.label}>Progress (%)</Text>
              <View style={styles.optionRow}>
                {[0, 25, 50, 75, 100].map(val => (
                  <TouchableOpacity
                    key={val}
                    style={[styles.optionChip, progress === String(val) && styles.activeOptionChip]}
                    onPress={() => setProgress(String(val))}
                  >
                    <Text style={[styles.optionText, progress === String(val) && styles.activeOptionText]}>{val}%</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.reminderContainer}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Bell size={18} color="#666" style={{ marginRight: 10 }} />
                  <Text style={styles.label}>Reminder</Text>
                </View>
                <View style={styles.optionRow}>
                  {REMINDER_OPTIONS.map(opt => (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.optionChip, reminderMinutes === opt.value && styles.activeOptionChip]}
                      onPress={() => setReminderMinutes(opt.value)}
                    >
                      <Text style={[styles.optionText, reminderMinutes === opt.value && styles.activeOptionText]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <Text style={styles.label}>Recurrence</Text>
              <View style={styles.optionRow}>
                {['None', 'Daily', 'Weekly'].map(r => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.optionChip, recurrence === r && styles.activeOptionChip]}
                    onPress={() => setRecurrence(r)}
                  >
                    <Text style={[styles.optionText, recurrence === r && styles.activeOptionText]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Subtasks</Text>
              <View style={styles.subtaskInputRow}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Add subtask"
                  value={newSubtaskTitle}
                  onChangeText={setNewSubtaskTitle}
                  onSubmitEditing={() => {
                    if (newSubtaskTitle.trim()) {
                      setPendingSubtasks(prev => [...prev, newSubtaskTitle.trim()]);
                      setNewSubtaskTitle('');
                    }
                  }}
                />
                <TouchableOpacity
                  style={[styles.optionChip, { marginLeft: 8, marginBottom: 0, paddingHorizontal: 12 }]}
                  onPress={() => {
                    if (newSubtaskTitle.trim()) {
                      setPendingSubtasks(prev => [...prev, newSubtaskTitle.trim()]);
                      setNewSubtaskTitle('');
                    }
                  }}
                >
                  <Text style={styles.optionText}>Add</Text>
                </TouchableOpacity>
              </View>
              {pendingSubtasks.map((st, idx) => (
                <View key={`${st}-${idx}`} style={styles.subtaskPill}>
                  <Text style={styles.subtaskPillText}>{st}</Text>
                </View>
              ))}

              <Text style={styles.label}>Templates</Text>
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, { flex: 1, marginRight: 8 }]}
                  placeholder="Template name"
                  value={templateName}
                  onChangeText={setTemplateName}
                />
                <TouchableOpacity
                  style={[styles.optionChip, styles.saveTemplateBtn]}
                  onPress={async () => {
                    if (!templateName.trim()) return;
                    await saveTemplate(db, {
                      name: templateName.trim(),
                      title: title || 'Untitled Task',
                      description: desc,
                      category: newCategory,
                      priority,
                      recurrence_pattern: recurrence,
                    });
                    setTemplateName('');
                    fetchTemplates();
                  }}
                >
                  <Save size={16} color="#fff" />
                  <Text style={[styles.optionText, { color: '#fff' }]}>Save</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {templates.map(t => (
                  <TouchableOpacity
                    key={t.id}
                    style={[styles.templateChip, { marginRight: 8 }]}
                    onPress={() => {
                      setTitle(t.title);
                      setDesc(t.description);
                      setNewCategory(t.category);
                      setPriority(t.priority);
                      setRecurrence(t.recurrence_pattern);
                    }}
                  >
                    <Layers size={14} color={colors.primary} />
                    <Text style={[styles.optionText, { marginLeft: 6 }]}>{t.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity style={styles.saveBtn} onPress={handleAddTodo}>
                <Text style={styles.saveBtnText}>Add Task</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingTop: 50,
  },
  filterContainer: {
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterScroll: {
    paddingBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    marginRight: 8,
  },
  activeFilterChip: {
    backgroundColor: colors.primary,
  },
  filterText: {
    color: '#666',
    fontWeight: '500',
  },
  activeFilterText: {
    color: '#fff',
  },
  list: {
    padding: 12,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  completedCard: {
    opacity: 0.7,
  },
  cardContent: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  desc: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  dateTimeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#eee',
  },
  dateTimeText: {
    marginLeft: 8,
    color: '#333',
  },
  deleteBtn: {
    padding: 8,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#777',
    fontSize: 12,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.primary,
    borderRadius: 4,
    flex: 1,
  },
  progressText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 12,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    marginTop: 16,
    color: '#aaa',
    fontSize: 16,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  reminderContainer: {
    marginBottom: 16,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  subtaskContainer: {
    marginTop: 8,
    gap: 6,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtaskText: {
    color: '#444',
    fontSize: 14,
  },
  subtaskInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  subtaskPill: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 6,
  },
  subtaskPillText: {
    color: '#555',
    fontWeight: '600',
  },
  saveTemplateBtn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f5f7fb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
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
    height: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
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
});
