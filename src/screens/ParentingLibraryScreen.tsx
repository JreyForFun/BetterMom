import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Modal, TextInput } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { getArticles, toggleArticleBookmark, toggleArticleRead, Article } from '../db/db-service';
import { Bookmark, ChevronRight, CheckCircle, Search, X } from 'lucide-react-native';

const CATEGORIES = ['All', 'Discipline', 'Development', 'Sleep', 'Nutrition'];

export default function ParentingLibraryScreen({ navigation }: any) {
  const db = useSQLiteContext();
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function load() {
      const data = await getArticles(db, 'All'); // Fetch all to allow client-side searching
      setArticles(data);
    }
    load();
  }, [db]);

  const handleToggleBookmark = async (id: number, status: number) => {
    await toggleArticleBookmark(db, id, status);
    const data = await getArticles(db, 'All');
    setArticles(data);
    if (selectedArticle && selectedArticle.id === id) {
      setSelectedArticle({ ...selectedArticle, is_bookmarked: status ? 0 : 1 });
    }
  };

  const handleToggleRead = async (id: number, status: number) => {
    await toggleArticleRead(db, id, status);
    const data = await getArticles(db, 'All');
    setArticles(data);
    if (selectedArticle && selectedArticle.id === id) {
      setSelectedArticle({ ...selectedArticle, is_read: status ? 0 : 1 });
    }
  };

  const filteredArticles = articles.filter(a => {
    const matchesCategory = selectedCategory === 'All' || a.category === selectedCategory;
    const matchesSearch = a.title.toLowerCase().includes(searchQuery.toLowerCase()) || a.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const readCount = articles.filter(a => a.is_read).length;
  const totalCount = articles.length;

  const openArticle = (article: Article) => {
    setSelectedArticle(article);
    setModalVisible(true);
  };

  const renderItem = ({ item }: { item: Article }) => (
    <TouchableOpacity style={styles.card} onPress={() => openArticle(item)}>
      <View style={styles.cardHeader}>
        <Text style={styles.category}>{item.category}</Text>
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => handleToggleRead(item.id, item.is_read)} style={{ marginRight: 12 }}>
            <CheckCircle
              size={20}
              color={item.is_read ? colors.secondary : '#ccc'}
              fill={item.is_read ? colors.secondary : 'none'}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleToggleBookmark(item.id, item.is_bookmarked)}>
            <Bookmark
              size={20}
              color={item.is_bookmarked ? colors.primary : '#ccc'}
              fill={item.is_bookmarked ? colors.primary : 'none'}
            />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.preview} numberOfLines={2}>{item.content}</Text>
      <View style={styles.readMore}>
        <Text style={styles.readMoreText}>{item.is_read ? 'Read' : 'Read Article'}</Text>
        <ChevronRight size={16} color={colors.secondary} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Search size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search articles..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Text style={styles.progressText}>Reading Progress: {readCount} / {totalCount}</Text>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: totalCount > 0 ? `${(readCount / totalCount) * 100}%` : '0%' }]} />
        </View>
      </View>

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
      </View>

      <FlatList
        data={filteredArticles}
        keyExtractor={item => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        {selectedArticle && (
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <X size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll}>
              <Text style={styles.modalCategory}>{selectedArticle.category}</Text>
              <Text style={styles.modalTitle}>{selectedArticle.title}</Text>
              <Text style={styles.modalBody}>{selectedArticle.content}</Text>

              <TouchableOpacity
                style={[styles.markReadBtn, selectedArticle.is_read ? styles.unreadBtn : styles.readBtn]}
                onPress={() => handleToggleRead(selectedArticle.id, selectedArticle.is_read)}
              >
                <Text style={[styles.markReadText, selectedArticle.is_read ? styles.unreadText : styles.readText]}>
                  {selectedArticle.is_read ? 'Mark as Unread' : 'Mark as Read'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    height: 50,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  progressContainer: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    fontWeight: '600',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 3,
  },
  filterContainer: {
    paddingVertical: 12,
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
  list: {
    padding: 16,
    paddingTop: 0,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  category: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 8,
  },
  preview: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  readMore: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  readMoreText: {
    color: colors.secondary,
    fontWeight: '600',
    marginRight: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    padding: 16,
    alignItems: 'flex-end',
  },
  closeBtn: {
    padding: 8,
  },
  modalScroll: {
    padding: 24,
    paddingTop: 0,
  },
  modalCategory: {
    color: colors.secondary,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 20,
  },
  modalBody: {
    fontSize: 16,
    lineHeight: 26,
    color: '#333',
    marginBottom: 30,
  },
  markReadBtn: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 40,
    borderWidth: 2,
  },
  readBtn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  unreadBtn: {
    backgroundColor: '#fff',
    borderColor: colors.primary,
  },
  markReadText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  readText: {
    color: '#fff',
  },
  unreadText: {
    color: colors.primary,
  }
});
