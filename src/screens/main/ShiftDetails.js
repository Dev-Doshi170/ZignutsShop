import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Platform
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Ionicons';

const STATIC_DATA = {
  "status": "success",
  "message": "Timetable fetched successfully",
  "teacher": {
    "id": "TCH001",
    "name": "John Doe",
    "email": "johndoe@example.com",
    "department": "Mathematics"
  },
  "timetable": [
    {
      "date": "2025-10-16",
      "day": "Thursday",
      "is_holiday": false,
      "holiday_name": null,
      "is_week_off": false,
      "schedule": [
        {
          "period_id": "P1",
          "start_time": "08:00",
          "end_time": "08:45",
          "subject": "Algebra",
          "subject_code": "MATH101",
          "class_id": "C8A",
          "class_name": "Grade 8",
          "section": "A",
          "room_no": "201",
          "remarks": "Chapter 4 - Linear Equations",
          "is_proxy": false,
          "original_teacher": null,
          "proxy_reason": null
        },
        {
          "period_id": "P2",
          "start_time": "09:00",
          "end_time": "09:45",
          "subject": "Science",
          "subject_code": "SCI201",
          "class_id": "C7B",
          "class_name": "Grade 7",
          "section": "B",
          "room_no": "205",
          "remarks": "Test scheduled",
          "is_proxy": true,
          "original_teacher": {
            "id": "TCH005",
            "name": "Emily Smith"
          },
          "proxy_reason": "Sick leave"
        }
      ]
    },
    {
      "date": "2025-10-17",
      "day": "Friday",
      "is_holiday": true,
      "holiday_name": "Diwali",
      "is_week_off": false,
      "schedule": []
    },
    {
      "date": "2025-10-18",
      "day": "Saturday",
      "is_holiday": false,
      "holiday_name": null,
      "is_week_off": true,
      "schedule": []
    },
    {
      "date": "2025-10-19",
      "day": "Sunday",
      "is_holiday": false,
      "holiday_name": null,
      "is_week_off": true,
      "schedule": []
    }
  ]
};

const TimetableScreen = () => {
  const [date, setDate] = useState(new Date('2025-10-16'));
  const [showPicker, setShowPicker] = useState(false);

  const formattedDate = date.toISOString().split('T')[0];

  const selectedDayData = STATIC_DATA.timetable.find(item => item.date === formattedDate);

  const onChangeDate = (event, selectedDate) => {
    setShowPicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  const renderPeriodCard = ({ item }) => (
    <View style={[styles.card, item.is_proxy && styles.proxyCard]}>
      <View style={styles.cardTop}>
        <Text style={styles.timeText}>{item.start_time} - {item.end_time}</Text>
        <Text style={styles.periodId}>{item.period_id}</Text>
      </View>
      <Text style={styles.subjectText}>
        {item.subject} <Text style={styles.subjectCode}>({item.subject_code})</Text>
      </Text>
      <Text style={styles.classText}>
        {item.class_name} - {item.section} | 🏫 Room {item.room_no}
      </Text>
      {item.remarks && <Text style={styles.remarksText}>📝 {item.remarks}</Text>}
      {item.is_proxy && item.original_teacher && (
        <Text style={styles.proxyText}>
          👥 Proxy for {item.original_teacher.name} ({item.proxy_reason})
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Icon name="calendar-outline" size={26} color="#fff" />
        <Text style={styles.headerTitle}>My Timetable</Text>
        <View style={{ width: 26 }} />
      </View>

      {/* Teacher Info */}
      <View style={styles.teacherCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {STATIC_DATA.teacher.name.split(' ').map(n => n[0]).join('')}
          </Text>
        </View>
        <View>
          <Text style={styles.teacherName}>{STATIC_DATA.teacher.name}</Text>
          <Text style={styles.teacherDept}>{STATIC_DATA.teacher.department}</Text>
          <Text style={styles.teacherEmail}>{STATIC_DATA.teacher.email}</Text>
        </View>
      </View>

      {/* Date Filter */}
      <TouchableOpacity style={styles.datePickerBtn} onPress={() => setShowPicker(true)}>
        <Icon name="calendar" size={20} color="#146fba" style={{ marginRight: 8 }} />
        <Text style={styles.datePickerText}>
          {date.toDateString()}
        </Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onChangeDate}
        />
      )}

      {/* Main Content */}
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {selectedDayData ? (
          selectedDayData.is_holiday ? (
            <View style={styles.centerCard}>
              <Text style={styles.centerTitle}>🎉 {selectedDayData.holiday_name}</Text>
              <Text style={styles.centerSubtitle}>No classes scheduled</Text>
            </View>
          ) : selectedDayData.is_week_off ? (
            <View style={styles.centerCard}>
              <Text style={styles.centerTitle}>🌿 Week Off</Text>
              <Text style={styles.centerSubtitle}>Enjoy your day!</Text>
            </View>
          ) : (
            <FlatList
              data={selectedDayData.schedule}
              renderItem={renderPeriodCard}
              keyExtractor={item => item.period_id}
              ListEmptyComponent={
                <View style={styles.centerCard}>
                  <Text style={styles.centerTitle}>📭 No Periods</Text>
                  <Text style={styles.centerSubtitle}>No schedule for today</Text>
                </View>
              }
            />
          )
        ) : (
          <View style={styles.centerCard}>
            <Text style={styles.centerTitle}>📅 No Timetable Found</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default TimetableScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#146fba',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  teacherCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    backgroundColor: '#146fba',
    height: 50,
    width: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#fff', fontWeight: '600', fontSize: 18 },
  teacherName: { fontSize: 16, fontWeight: '600', color: '#212529' },
  teacherDept: { fontSize: 14, color: '#6c757d' },
  teacherEmail: { fontSize: 12, color: '#adb5bd' },

  datePickerBtn: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  datePickerText: { fontSize: 15, color: '#146fba', fontWeight: '500' },

  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#146fba',
  },
  proxyCard: {
    borderLeftColor: '#f5a623',
    backgroundColor: '#fff9f0',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  timeText: { fontSize: 13, fontWeight: '500', color: '#212529' },
  periodId: { fontSize: 12, color: '#6c757d' },
  subjectText: { fontSize: 16, fontWeight: '600', color: '#212529' },
  subjectCode: { fontSize: 14, color: '#6c757d' },
  classText: { fontSize: 14, color: '#6c757d', marginTop: 4 },
  remarksText: { fontSize: 13, color: '#495057', marginTop: 4 },
  proxyText: { fontSize: 13, color: '#f5a623', marginTop: 4 },

  centerCard: {
    marginHorizontal: 16,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 30,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  centerTitle: { fontSize: 18, fontWeight: '600', color: '#212529' },
  centerSubtitle: { fontSize: 14, color: '#6c757d', marginTop: 4 },
});
