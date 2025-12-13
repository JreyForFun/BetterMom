import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView, Platform, Share, Modal, TextInput } from 'react-native';
import { colors } from '../theme/colors';
import { registerForPushNotificationsAsync, scheduleDailyNotification, cancelNotifications } from '../utils/notifications';
import { useSQLiteContext } from 'expo-sqlite';
import { getSetting, saveSetting } from '../db/db-service';
import { Bell, Moon, Trash2, ChevronRight, Share2, X } from 'lucide-react-native';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importData, setImportData] = useState('');

  useEffect(() => {
    // Load settings from DB
    const loadSettings = async () => {
      try {
        const notif = await getSetting(db, 'notifications_enabled');
        const theme = await getSetting(db, 'dark_mode');
        setNotificationsEnabled(notif === 'true');
        setDarkMode(theme === 'true');

        // Initialize notifications permission/channel safely
        try {
          registerForPushNotificationsAsync();
        } catch (e) {
          console.log('Notification init error (simulated dev env?):', e);
        }
      } catch (e) {
        console.error('Settings load error:', e);
      }
    };
    loadSettings();
  }, [db]);

  const toggleNotifications = async (value: boolean) => {
    setNotificationsEnabled(value);
    await saveSetting(db, 'notifications_enabled', value ? 'true' : 'false');

    if (value) {
      await scheduleDailyNotification(9, 0, "BetterMom Daily Tip", "Take a moment for yourself today!");
    } else {
      await cancelNotifications();
    }
  };

  const toggleDarkMode = async (value: boolean) => {
    setDarkMode(value);
    await saveSetting(db, 'dark_mode', value ? 'true' : 'false');
    alert(value ? 'Dark Mode preference saved. (Restart may be required)' : 'Light Mode saved.');
  };

  const handleExport = async () => {
    try {
      const todos = await db.getAllAsync('SELECT * FROM todos');
      const subtasks = await db.getAllAsync('SELECT * FROM todo_subtasks');
      const meals = await db.getAllAsync('SELECT * FROM meal_plans');
      const events = await db.getAllAsync('SELECT * FROM schedule_events');

      const backup = {
        version: 2,
        date: new Date().toISOString(),
        data: { todos, subtasks, meals, events }
      };

      await Share.share({
        message: JSON.stringify(backup),
        title: 'BetterMom Backup'
      });
    } catch (e) {
      alert('Export failed');
      console.error(e);
    }
  };

  const handleImport = async () => {
    try {
      if (!importData.trim()) return;

      let backup;
      try {
        backup = JSON.parse(importData);
      } catch (e) {
        alert('Invalid JSON format. Please copy exactly the exported text.');
        return;
      }

      // Handle Version 1 (partial) and Version 2 (full)
      if (backup.version >= 1 && backup.data) {
        // Todos
        if (backup.data.todos) {
          await db.runAsync('DELETE FROM todos');
          for (const t of backup.data.todos) {
            await db.runAsync(
              `INSERT INTO todos (
                id, title, description, category, priority, due_date, 
                start_time, end_time, assignee, progress, reminder_minutes, 
                is_completed, is_recurring, recurrence_pattern, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              t.id, // Preserve ID
              t.title,
              t.description || '',
              t.category,
              t.priority || 'Medium',
              t.due_date || new Date().toISOString(),
              t.start_time || null,
              t.end_time || null,
              t.assignee || null,
              t.progress || 0,
              t.reminder_minutes || 0,
              t.is_completed || 0,
              t.is_recurring || 0,
              t.recurrence_pattern || null,
              t.created_at || new Date().toISOString()
            );
          }
        }

        // Subtasks
        if (backup.data.subtasks) {
          await db.runAsync('DELETE FROM todo_subtasks');
          for (const st of backup.data.subtasks) {
            await db.runAsync(
              'INSERT INTO todo_subtasks (id, todo_id, title, is_completed) VALUES (?, ?, ?, ?)',
              st.id, st.todo_id, st.title, st.is_completed || 0
            );
          }
        }

        // Meal Plans
        if (backup.data.meals) {
          await db.runAsync('DELETE FROM meal_plans');
          for (const m of backup.data.meals) {
            await db.runAsync(
              'INSERT INTO meal_plans (date, meal_type, meal_id, notes) VALUES (?, ?, ?, ?)',
              m.date, m.meal_type, m.meal_id, m.notes || ''
            );
          }
        }

        // Schedule Events
        if (backup.data.events) {
          await db.runAsync('DELETE FROM schedule_events');
          for (const e of backup.data.events) {
            await db.runAsync(
              `INSERT INTO schedule_events (
                id, title, date, start_time, end_time, category, color, 
                is_recurring, recurrence_pattern, reminder_minutes, notes
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              e.id, // Preserve ID
              e.title,
              e.date,
              e.start_time,
              e.end_time,
              e.category,
              e.color,
              e.is_recurring || 0,
              e.recurrence_pattern || null,
              e.reminder_minutes || 0,
              e.notes || ''
            );
          }
        }

        alert('Data restored successfully!');
        setShowImportModal(false);
        setImportData('');
      } else {
        alert('Invalid backup format version.');
      }
    } catch (e) {
      console.error(e);
      alert('Import failed due to an error.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <ScrollView style={styles.container}>
        {/* Notifications Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#e3f2fd' }]}>
                <Bell size={20} color={colors.primary} />
              </View>
              <Text style={styles.rowLabel}>Daily Tip Notification</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: '#767577', true: colors.primary }}
              thumbColor={notificationsEnabled ? '#fff' : '#f4f3f4'}
            />
          </View>
          <View style={styles.row}>
            <Text style={styles.subLabel}>Time (Default 9:00 AM)</Text>
          </View>
        </View>

        {/* Data Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          <TouchableOpacity style={styles.row} onPress={handleExport}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#e0f7fa' }]}>
                <Share2 size={20} color="#006064" />
              </View>
              <Text style={styles.rowLabel}>Backup Data (Export)</Text>
            </View>
            <ChevronRight size={20} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.row} onPress={() => setShowImportModal(true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#e0f7fa' }]}>
                <Trash2 size={20} color="#006064" style={{ transform: [{ rotate: '180deg' }] }} />
              </View>
              <Text style={styles.rowLabel}>Restore Data (Import)</Text>
            </View>
            <ChevronRight size={20} color="#ccc" />
          </TouchableOpacity>
        </View>

        {/* Appearance Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#f3e5f5' }]}>
                <Moon size={20} color="#ab47bc" />
              </View>
              <Text style={styles.rowLabel}>Dark Mode</Text>
            </View>
            <Switch
              value={darkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: '#767577', true: colors.primary }}
            />
          </View>
        </View>

        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>BetterMom v1.0.0</Text>
        </View>
      </ScrollView>

      {/* Modal should be outside ScrollView for better overlay handling */}
      <Modal visible={showImportModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Restore Data</Text>
              <TouchableOpacity onPress={() => setShowImportModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Paste your backup JSON here:</Text>
            <TextInput
              style={[styles.input, { height: 120 }]}
              multiline
              value={importData}
              onChangeText={setImportData}
              placeholder='{"version": 1, "data": ...}'
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleImport}>
              <Text style={styles.saveBtnText}>Restore Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.secondary,
    marginBottom: 16,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  subLabel: {
    fontSize: 14,
    color: '#888',
    marginLeft: 48,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    marginBottom: 60,
  },
  versionText: {
    color: '#aaa',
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
    minHeight: 350,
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
    fontSize: 14,
    textAlignVertical: 'top',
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
});
