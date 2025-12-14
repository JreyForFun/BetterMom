import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, Platform, ScrollView, Share, Alert, KeyboardAvoidingView } from 'react-native';

import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { getEventsForDay, addEvent, deleteEvent, updateEvent, type ScheduleEvent } from '../db/db-service';
import { scheduleNotification, cancelNotifications } from '../utils/notifications';
import { Plus, Trash2, Clock, Calendar as CalendarIcon, X, ChevronLeft, ChevronRight, Edit, Search, Filter, Share2, Bell } from 'lucide-react-native';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CATEGORIES = [
  { name: 'Chore', color: '#ffadad' },
  { name: 'Work', color: '#ffd6a5' },
  { name: 'Kids', color: '#fdffb6' },
  { name: 'Self Care', color: '#caffbf' },
  { name: 'Errands', color: '#9bf6ff' },
  { name: 'Other', color: '#a0c4ff' },
];

const RECURRENCE_PATTERNS = ['None', 'Daily', 'Weekly', 'Monthly'];
const REMINDER_OPTIONS = [
  { label: 'No reminder', value: 0 },
  { label: '5 minutes before', value: 5 },
  { label: '15 minutes before', value: 15 },
  { label: '30 minutes before', value: 30 },
  { label: '1 hour before', value: 60 },
  { label: '1 day before', value: 1440 },
];

type ViewMode = 'week' | 'month';

export default function ScheduleScreen() {
  const db = useSQLiteContext();
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [weekDates, setWeekDates] = useState<Date[]>([]);
  const [monthDates, setMonthDates] = useState<Date[]>([]);
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [allEvents, setAllEvents] = useState<ScheduleEvent[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [startHour, setStartHour] = useState('09');
  const [startMinute, setStartMinute] = useState('00');
  const [startPeriod, setStartPeriod] = useState<'AM' | 'PM'>('AM');
  const [endHour, setEndHour] = useState('10');
  const [endMinute, setEndMinute] = useState('00');
  const [endPeriod, setEndPeriod] = useState<'AM' | 'PM'>('AM');
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrencePattern, setRecurrencePattern] = useState('None');
  const [reminderMinutes, setReminderMinutes] = useState(0);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  // Convert 12-hour to 24-hour format
  const convertTo24Hour = (hour: string, period: 'AM' | 'PM') => {
    let h = parseInt(hour);
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h.toString().padStart(2, '0');
  };

  // Update time strings when time picker values change
  useEffect(() => {
    const hour24 = convertTo24Hour(startHour, startPeriod);
    setStartTime(`${hour24}:${startMinute}`);
  }, [startHour, startMinute, startPeriod]);

  useEffect(() => {
    const hour24 = convertTo24Hour(endHour, endPeriod);
    setEndTime(`${hour24}:${endMinute}`);
  }, [endHour, endMinute, endPeriod]);

  // Generate week dates
  useEffect(() => {
    const today = new Date();
    const currentDay = today.getDay();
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

  // Generate month dates
  useEffect(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + monthOffset;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const dates = [];
    const startPadding = firstDay.getDay();

    // Add previous month days
    for (let i = startPadding - 1; i >= 0; i--) {
      const d = new Date(firstDay);
      d.setDate(d.getDate() - i - 1);
      dates.push(d);
    }

    // Add current month days
    for (let i = 1; i <= lastDay.getDate(); i++) {
      dates.push(new Date(year, month, i));
    }

    // Add next month days to complete grid
    const remaining = 42 - dates.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(lastDay);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }

    setMonthDates(dates);
  }, [monthOffset]);

  const fetchEvents = useCallback(async () => {
    const dateStr = selectedDate.toISOString().split('T')[0];
    const loaded = await getEventsForDay(db, dateStr);
    setEvents(loaded);
  }, [db, selectedDate]);

  const fetchAllEvents = useCallback(async () => {
    const all = await db.getAllAsync<ScheduleEvent>('SELECT * FROM events ORDER BY date, start_time');
    setAllEvents(all);
  }, [db]);

  useEffect(() => {
    fetchEvents();
    fetchAllEvents();
  }, [fetchEvents, fetchAllEvents]);

  const resetForm = () => {
    setTitle('');
    setStartTime('09:00');
    setEndTime('10:00');
    setStartHour('09');
    setStartMinute('00');
    setStartPeriod('AM');
    setEndHour('10');
    setEndMinute('00');
    setEndPeriod('AM');
    setSelectedCategory(CATEGORIES[0]);
    setNotes('');
    setIsRecurring(false);
    setRecurrencePattern('None');
    setReminderMinutes(0);
    setEditingEvent(null);
  };

  const handleAddEvent = async () => {
    if (!title.trim()) return;

    const eventData = {
      title,
      date: selectedDate.toISOString().split('T')[0],
      start_time: startTime,
      end_time: endTime,
      category: selectedCategory.name,
      color: selectedCategory.color,
      is_recurring: isRecurring ? 1 : 0,
      recurrence_pattern: recurrencePattern,
      reminder_minutes: reminderMinutes,
      notes: notes.trim()
    };

    if (editingEvent) {
      await updateEvent(db, editingEvent.id, eventData);
    } else {
      await addEvent(db, eventData);

      // If recurring, create next 12 instances
      if (isRecurring && recurrencePattern !== 'None') {
        const baseDate = new Date(selectedDate);

        for (let i = 1; i <= 12; i++) {
          const nextDate = new Date(baseDate);

          if (recurrencePattern === 'Daily') {
            nextDate.setDate(baseDate.getDate() + i);
          } else if (recurrencePattern === 'Weekly') {
            nextDate.setDate(baseDate.getDate() + (i * 7));
          } else if (recurrencePattern === 'Monthly') {
            nextDate.setMonth(baseDate.getMonth() + i);
          }

          await addEvent(db, {
            ...eventData,
            date: nextDate.toISOString().split('T')[0]
          });
        }
      }
    }

    // Schedule notification
    if (reminderMinutes > 0) {
      const [hours, minutes] = startTime.split(':').map(Number);
      const triggerDate = new Date(selectedDate);
      triggerDate.setHours(hours, minutes, 0, 0);
      triggerDate.setMinutes(triggerDate.getMinutes() - reminderMinutes);

      if (triggerDate > new Date()) {
        await scheduleNotification(title, `Reminder: ${title} starts at ${startTime}`, triggerDate);
      }
    }

    setShowAddModal(false);
    resetForm();
    fetchEvents();
    fetchAllEvents();
  };

  const handleEditEvent = (event: ScheduleEvent) => {
    setEditingEvent(event);
    setTitle(event.title);
    setStartTime(event.start_time);
    setEndTime(event.end_time);
    setSelectedCategory(CATEGORIES.find(c => c.name === event.category) || CATEGORIES[0]);
    setNotes(event.notes || '');
    setIsRecurring(event.is_recurring === 1);
    setRecurrencePattern(event.recurrence_pattern || 'None');
    setReminderMinutes(event.reminder_minutes || 0);
    setShowDetailModal(false);
    setShowAddModal(true);
  };

  const handleDeleteEvent = async (id: number) => {
    Alert.alert(
      'Delete Event',
      'Are you sure you want to delete this event?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteEvent(db, id);
            setShowDetailModal(false);
            fetchEvents();
            fetchAllEvents();
          }
        }
      ]
    );
  };

  const handleShareEvent = async (event: ScheduleEvent) => {
    const message = `📅 ${event.title}\n📍 ${event.date}\n🕐 ${event.start_time} - ${event.end_time}\n📝 ${event.category}${event.notes ? `\n\nNotes: ${event.notes}` : ''}`;

    try {
      await Share.share({ message });
    } catch (error) {
      console.warn('Error sharing event:', error);
    }
  };

  const isSameDate = (d1: Date, d2: Date) => {
    return d1.toISOString().split('T')[0] === d2.toISOString().split('T')[0];
  };

  const isToday = (date: Date) => {
    return isSameDate(date, new Date());
  };

  const getEventsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return allEvents.filter(e => e.date === dateStr);
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch = searchQuery === '' || event.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === null || event.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const renderWeekView = () => (
    <View style={styles.weekContainer}>
      <View style={styles.weekHeader}>
        <TouchableOpacity onPress={() => setWeekOffset(weekOffset - 1)} style={styles.navButton}>
          <ChevronLeft size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.weekTitle}>
          {weekDates[0]?.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {weekDates[6]?.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={() => setWeekOffset(weekOffset + 1)} style={styles.navButton}>
          <ChevronRight size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.daysRow}>
        {weekDates.map((date, index) => {
          const isSelected = isSameDate(date, selectedDate);
          const todayDate = isToday(date);
          const dayEvents = getEventsForDate(date);

          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.dayCell,
                isSelected && styles.selectedDay,
                todayDate && styles.todayCell
              ]}
              onPress={() => setSelectedDate(date)}
            >
              <Text style={[styles.dayLabel, isSelected && styles.selectedDayText]}>{DAYS[index]}</Text>
              <Text style={[styles.dateLabel, isSelected && styles.selectedDayText, todayDate && styles.todayText]}>
                {date.getDate()}
              </Text>
              {dayEvents.length > 0 && (
                <View style={styles.eventDot} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderMonthView = () => {
    const currentMonth = new Date();
    currentMonth.setMonth(currentMonth.getMonth() + monthOffset);

    return (
      <View style={styles.monthContainer}>
        <View style={styles.monthHeader}>
          <TouchableOpacity onPress={() => setMonthOffset(monthOffset - 1)} style={styles.navButton}>
            <ChevronLeft size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </Text>
          <TouchableOpacity onPress={() => setMonthOffset(monthOffset + 1)} style={styles.navButton}>
            <ChevronRight size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.monthDaysHeader}>
          {DAYS.map(day => (
            <Text key={day} style={styles.monthDayLabel}>{day}</Text>
          ))}
        </View>

        <View style={styles.monthGrid}>
          {monthDates.map((date, index) => {
            const isSelected = isSameDate(date, selectedDate);
            const todayDate = isToday(date);
            const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
            const dayEvents = getEventsForDate(date);

            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.monthDayCell,
                  isSelected && styles.selectedMonthDay,
                  todayDate && styles.todayMonthCell
                ]}
                onPress={() => {
                  setSelectedDate(date);
                }}
              >
                <Text style={[
                  styles.monthDateLabel,
                  !isCurrentMonth && styles.otherMonthDate,
                  isSelected && styles.selectedMonthText,
                  todayDate && styles.todayText
                ]}>
                  {date.getDate()}
                </Text>
                {dayEvents.length > 0 && isCurrentMonth && (
                  <View style={styles.monthEventDot} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderEventItem = ({ item }: { item: ScheduleEvent }) => (
    <TouchableOpacity
      style={[styles.eventCard, { borderLeftColor: item.color }]}
      onPress={() => {
        setEditingEvent(item);
        setShowDetailModal(true);
      }}
    >
      <View style={styles.eventHeader}>
        <Text style={styles.eventTitle}>{item.title}</Text>
        {item.is_recurring === 1 && (
          <View style={styles.recurringBadge}>
            <Text style={styles.recurringText}>↻</Text>
          </View>
        )}
      </View>
      <View style={styles.eventDetails}>
        <Clock size={14} color="#666" />
        <Text style={styles.eventTime}>{item.start_time} - {item.end_time}</Text>
      </View>
      <View style={styles.eventMeta}>
        <View style={[styles.categoryBadge, { backgroundColor: item.color }]}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
        {item.reminder_minutes > 0 && (
          <View style={styles.reminderBadge}>
            <Bell size={12} color={colors.accent} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* View Mode Toggle */}
      <View style={styles.viewModeToggle}>
        <TouchableOpacity
          style={[styles.toggleButton, viewMode === 'week' && styles.activeToggle]}
          onPress={() => setViewMode('week')}
        >
          <Text style={[styles.toggleText, viewMode === 'week' && styles.activeToggleText]}>Week</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleButton, viewMode === 'month' && styles.activeToggle]}
          onPress={() => setViewMode('month')}
        >
          <Text style={[styles.toggleText, viewMode === 'month' && styles.activeToggleText]}>Month</Text>
        </TouchableOpacity>
      </View>

      {/* Calendar View */}
      {viewMode === 'week' ? renderWeekView() : renderMonthView()}

      {/* Action Buttons */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionButton} onPress={() => setShowSearchModal(true)}>
          <Search size={20} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => {
          filterCategory === null ? setFilterCategory(CATEGORIES[0].name) : setFilterCategory(null);
        }}>
          <Filter size={20} color={filterCategory ? colors.accent : colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Events List */}
      <View style={styles.eventsSection}>
        <Text style={styles.sectionTitle}>
          Events for {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>

        {filteredEvents.length === 0 ? (
          <View style={styles.emptyState}>
            <CalendarIcon size={48} color="#ccc" />
            <Text style={styles.emptyText}>No events scheduled</Text>
          </View>
        ) : (
          <FlatList
            data={filteredEvents}
            renderItem={renderEventItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.eventsList}
          />
        )}
      </View>

      {/* Add Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          resetForm();
          setShowAddModal(true);
        }}
      >
        <Plus size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add/Edit Event Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingEvent ? 'Edit Event' : 'Add Event'}</Text>
              <TouchableOpacity onPress={() => {
                setShowAddModal(false);
                resetForm();
              }}>
                <X size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} contentContainerStyle={{ paddingBottom: 20 }}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Event title"
                placeholderTextColor="#999"
              />

              <View style={styles.timeRow}>
                <View style={styles.timeInput}>
                  <Text style={styles.label}>Start Time</Text>
                  <View style={styles.timePickerRow}>
                    <TextInput
                      style={styles.timePickerInput}
                      value={startHour}
                      onChangeText={setStartHour}
                      onBlur={() => {
                        let num = parseInt(startHour) || 0;
                        if (num < 1) num = 1;
                        if (num > 12) num = 12;
                        setStartHour(num.toString().padStart(2, '0'));
                      }}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="09"
                      placeholderTextColor="#999"
                    />
                    <Text style={styles.timeSeparator}>:</Text>
                    <TextInput
                      style={styles.timePickerInput}
                      value={startMinute}
                      onChangeText={setStartMinute}
                      onBlur={() => {
                        let num = parseInt(startMinute) || 0;
                        if (num < 0) num = 0;
                        if (num > 59) num = 59;
                        setStartMinute(num.toString().padStart(2, '0'));
                      }}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="00"
                      placeholderTextColor="#999"
                    />
                    <View style={styles.periodButtons}>
                      <TouchableOpacity
                        style={[styles.periodButton, startPeriod === 'AM' && styles.periodButtonActive]}
                        onPress={() => setStartPeriod('AM')}
                      >
                        <Text style={[styles.periodText, startPeriod === 'AM' && styles.periodTextActive]}>AM</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.periodButton, startPeriod === 'PM' && styles.periodButtonActive]}
                        onPress={() => setStartPeriod('PM')}
                      >
                        <Text style={[styles.periodText, startPeriod === 'PM' && styles.periodTextActive]}>PM</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
                <View style={styles.timeInput}>
                  <Text style={styles.label}>End Time</Text>
                  <View style={styles.timePickerRow}>
                    <TextInput
                      style={styles.timePickerInput}
                      value={endHour}
                      onChangeText={setEndHour}
                      onBlur={() => {
                        let num = parseInt(endHour) || 0;
                        if (num < 1) num = 1;
                        if (num > 12) num = 12;
                        setEndHour(num.toString().padStart(2, '0'));
                      }}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="10"
                      placeholderTextColor="#999"
                    />
                    <Text style={styles.timeSeparator}>:</Text>
                    <TextInput
                      style={styles.timePickerInput}
                      value={endMinute}
                      onChangeText={setEndMinute}
                      onBlur={() => {
                        let num = parseInt(endMinute) || 0;
                        if (num < 0) num = 0;
                        if (num > 59) num = 59;
                        setEndMinute(num.toString().padStart(2, '0'));
                      }}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="00"
                      placeholderTextColor="#999"
                    />
                    <View style={styles.periodButtons}>
                      <TouchableOpacity
                        style={[styles.periodButton, endPeriod === 'AM' && styles.periodButtonActive]}
                        onPress={() => setEndPeriod('AM')}
                      >
                        <Text style={[styles.periodText, endPeriod === 'AM' && styles.periodTextActive]}>AM</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.periodButton, endPeriod === 'PM' && styles.periodButtonActive]}
                        onPress={() => setEndPeriod('PM')}
                      >
                        <Text style={[styles.periodText, endPeriod === 'PM' && styles.periodTextActive]}>PM</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>

              <Text style={styles.label}>Category</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.name}
                    style={[
                      styles.categoryChip,
                      { backgroundColor: cat.color },
                      selectedCategory.name === cat.name && styles.selectedChip
                    ]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text style={styles.chipText}>{cat.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Add notes or description..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
              />

              <Text style={styles.label}>Reminder</Text>
              <View style={styles.reminderGrid}>
                {REMINDER_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.reminderChip,
                      reminderMinutes === option.value && styles.selectedReminderChip
                    ]}
                    onPress={() => setReminderMinutes(option.value)}
                  >
                    <Text style={[
                      styles.reminderChipText,
                      reminderMinutes === option.value && styles.selectedReminderText
                    ]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.recurringSection}>
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setIsRecurring(!isRecurring)}
                >
                  <View style={[styles.checkbox, isRecurring && styles.checkboxChecked]}>
                    {isRecurring && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={styles.checkboxLabel}>Recurring Event</Text>
                </TouchableOpacity>

                {isRecurring && (
                  <View style={styles.recurrenceOptions}>
                    {RECURRENCE_PATTERNS.filter(p => p !== 'None').map((pattern) => (
                      <TouchableOpacity
                        key={pattern}
                        style={[
                          styles.recurrenceChip,
                          recurrencePattern === pattern && styles.selectedRecurrenceChip
                        ]}
                        onPress={() => setRecurrencePattern(pattern)}
                      >
                        <Text style={[
                          styles.recurrenceText,
                          recurrencePattern === pattern && styles.selectedRecurrenceText
                        ]}>
                          {pattern}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </ScrollView>

            <TouchableOpacity style={styles.saveButton} onPress={handleAddEvent}>
              <Text style={styles.saveButtonText}>{editingEvent ? 'Update Event' : 'Add Event'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Event Detail Modal */}
      <Modal visible={showDetailModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.detailModal}>
            {editingEvent && (
              <>
                <View style={styles.detailHeader}>
                  <Text style={styles.detailTitle}>{editingEvent.title}</Text>
                  <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                    <X size={24} color="#666" />
                  </TouchableOpacity>
                </View>

                <View style={styles.detailBody}>
                  <View style={styles.detailRow}>
                    <Clock size={18} color={colors.primary} />
                    <Text style={styles.detailText}>{editingEvent.start_time} - {editingEvent.end_time}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <CalendarIcon size={18} color={colors.primary} />
                    <Text style={styles.detailText}>{editingEvent.date}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <View style={[styles.categoryBadge, { backgroundColor: editingEvent.color }]}>
                      <Text style={styles.categoryText}>{editingEvent.category}</Text>
                    </View>
                  </View>

                  {editingEvent.is_recurring === 1 && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Recurring: {editingEvent.recurrence_pattern}</Text>
                    </View>
                  )}

                  {editingEvent.reminder_minutes > 0 && (
                    <View style={styles.detailRow}>
                      <Bell size={18} color={colors.accent} />
                      <Text style={styles.detailText}>
                        Reminder: {REMINDER_OPTIONS.find(r => r.value === editingEvent.reminder_minutes)?.label}
                      </Text>
                    </View>
                  )}

                  {editingEvent.notes && (
                    <View style={styles.notesSection}>
                      <Text style={styles.notesLabel}>Notes:</Text>
                      <Text style={styles.notesText}>{editingEvent.notes}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.detailActions}>
                  <TouchableOpacity
                    style={[styles.detailButton, styles.shareButton]}
                    onPress={() => handleShareEvent(editingEvent)}
                  >
                    <Share2 size={18} color={colors.primary} />
                    <Text style={styles.detailButtonText}>Share</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.detailButton, styles.editButton]}
                    onPress={() => handleEditEvent(editingEvent)}
                  >
                    <Edit size={18} color={colors.primary} />
                    <Text style={styles.detailButtonText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.detailButton, styles.deleteButton]}
                    onPress={() => handleDeleteEvent(editingEvent.id)}
                  >
                    <Trash2 size={18} color="#ff4444" />
                    <Text style={[styles.detailButtonText, { color: '#ff4444' }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Search Modal */}
      <Modal visible={showSearchModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.searchModal}>
            <View style={styles.searchHeader}>
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search events..."
                placeholderTextColor="#999"
                autoFocus
              />
              <TouchableOpacity onPress={() => {
                setShowSearchModal(false);
                setSearchQuery('');
              }}>
                <X size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterLabel}>Filter by Category:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              <TouchableOpacity
                style={[styles.filterChip, filterCategory === null && styles.activeFilterChip]}
                onPress={() => setFilterCategory(null)}
              >
                <Text style={[styles.filterChipText, filterCategory === null && styles.activeFilterText]}>All</Text>
              </TouchableOpacity>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.name}
                  style={[
                    styles.filterChip,
                    { backgroundColor: cat.color },
                    filterCategory === cat.name && styles.activeFilterChip
                  ]}
                  onPress={() => setFilterCategory(cat.name)}
                >
                  <Text style={styles.filterChipText}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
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
  viewModeToggle: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#f8f9fa',
    gap: 8,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  activeToggle: {
    backgroundColor: colors.primary,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeToggleText: {
    color: '#fff',
  },
  weekContainer: {
    backgroundColor: '#f8f9fa',
    paddingBottom: 12,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  weekTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  navButton: {
    padding: 4,
  },
  daysRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  selectedDay: {
    backgroundColor: colors.primary,
  },
  todayCell: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  dayLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  dateLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  selectedDayText: {
    color: '#fff',
  },
  todayText: {
    color: colors.accent,
    fontWeight: 'bold',
  },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
    marginTop: 4,
  },
  monthContainer: {
    backgroundColor: '#f8f9fa',
    paddingBottom: 12,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.primary,
  },
  monthDaysHeader: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  monthDayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
  },
  monthDayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  selectedMonthDay: {
    backgroundColor: colors.primary,
    borderRadius: 20,
  },
  todayMonthCell: {
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: 20,
  },
  monthDateLabel: {
    fontSize: 14,
    color: '#333',
  },
  otherMonthDate: {
    color: '#ccc',
  },
  selectedMonthText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  monthEventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
    position: 'absolute',
    bottom: 4,
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  actionButton: {
    padding: 8,
  },
  eventsSection: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 12,
  },
  eventsList: {
    paddingBottom: 80,
  },
  eventCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  recurringBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recurringText: {
    fontSize: 14,
    color: colors.accent,
    fontWeight: 'bold',
  },
  eventDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  eventTime: {
    fontSize: 14,
    color: '#666',
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  reminderBadge: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: '#999',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  modalBody: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  timeRow: {
    flexDirection: 'column',
    gap: 12,
  },
  timeInput: {
    flex: 1,
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 8,
    gap: 4,
  },
  timePickerInput: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    width: 40,
    padding: 4,
  },
  timeSeparator: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
  },
  periodButtons: {
    flexDirection: 'row',
    marginLeft: 8,
    gap: 4,
  },
  periodButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  periodButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  periodTextActive: {
    color: '#fff',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedChip: {
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  reminderGrid: {
    gap: 8,
  },
  reminderChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  selectedReminderChip: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  reminderChipText: {
    fontSize: 14,
    color: '#666',
  },
  selectedReminderText: {
    color: '#fff',
    fontWeight: '600',
  },
  recurringSection: {
    marginTop: 16,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#333',
  },
  recurrenceOptions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  recurrenceChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  selectedRecurrenceChip: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  recurrenceText: {
    fontSize: 14,
    color: '#666',
  },
  selectedRecurrenceText: {
    color: '#fff',
    fontWeight: '600',
  },
  saveButton: {
    margin: 20,
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  detailModal: {
    backgroundColor: '#fff',
    borderRadius: 20,
    margin: 20,
    maxHeight: '80%',
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  detailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    flex: 1,
  },
  detailBody: {
    padding: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  detailText: {
    fontSize: 16,
    color: '#666',
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  notesSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  notesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  notesText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  detailActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  detailButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  shareButton: {
    backgroundColor: '#f8f9fa',
  },
  editButton: {
    backgroundColor: '#f8f9fa',
  },
  deleteButton: {
    backgroundColor: '#fff',
    borderColor: '#ff4444',
  },
  detailButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  searchModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '50%',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  activeFilterChip: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  activeFilterText: {
    color: colors.primary,
  },
});
