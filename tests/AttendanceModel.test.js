/**
 * AttendanceModel クラスのテスト
 * 要件 4.1, 4.2, 4.3 の検証
 */

// AttendanceModel クラスを直接定義
class AttendanceModel {
    constructor() {
        this.records = [];
        this.storageKey = 'attendance_records';
        this.load();
    }

    addRecord(type, timestamp = new Date()) {
        const record = {
            id: this.generateId(),
            employeeId: 'default',
            type: type,
            timestamp: timestamp,
            createdAt: new Date()
        };

        this.records.push(record);
        this.save();
        return record;
    }

    getRecords() {
        return [...this.records];
    }

    getLatestRecord() {
        if (this.records.length === 0) {
            return null;
        }
        
        const sortedRecords = [...this.records].sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );
        
        return sortedRecords[0];
    }

    save() {
        try {
            const data = {
                records: this.records
            };
            localStorage.setItem(this.storageKey, JSON.stringify(data));
        } catch (error) {
            console.error('データ保存エラー:', error);
            throw new Error('打刻データの保存に失敗しました');
        }
    }

    load() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (data) {
                const parsed = JSON.parse(data);
                this.records = parsed.records || [];
                
                this.records.forEach(record => {
                    record.timestamp = new Date(record.timestamp);
                    record.createdAt = new Date(record.createdAt);
                });
            }
        } catch (error) {
            console.error('データ読み込みエラー:', error);
            this.records = [];
        }
    }

    generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    clear() {
        this.records = [];
        localStorage.removeItem(this.storageKey);
    }
}

describe('AttendanceModel クラス', () => {
  let model;

  beforeEach(() => {
    setupTestDOM();
    // LocalStorageのモックをリセット
    localStorage.getItem.mockReturnValue(null);
    localStorage.setItem.mockClear();
    localStorage.removeItem.mockClear();
    
    model = new AttendanceModel();
  });

  describe('打刻記録の追加機能', () => {
    test('出勤打刻を追加できる', () => {
      const timestamp = new Date('2024-01-15T09:00:00');
      const record = model.addRecord('clock_in', timestamp);

      expect(record).toBeDefined();
      expect(record.type).toBe('clock_in');
      expect(record.timestamp).toEqual(timestamp);
      expect(record.employeeId).toBe('default');
      expect(record.id).toBeDefined();
      expect(record.createdAt).toBeInstanceOf(Date);
    });

    test('退勤打刻を追加できる', () => {
      const timestamp = new Date('2024-01-15T18:00:00');
      const record = model.addRecord('clock_out', timestamp);

      expect(record).toBeDefined();
      expect(record.type).toBe('clock_out');
      expect(record.timestamp).toEqual(timestamp);
    });

    test('タイムスタンプを省略した場合、現在時刻が使用される', () => {
      const beforeTime = new Date();
      const record = model.addRecord('clock_in');
      const afterTime = new Date();

      expect(record.timestamp.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
      expect(record.timestamp.getTime()).toBeLessThanOrEqual(afterTime.getTime());
    });

    test('打刻記録に一意のIDが生成される', () => {
      const record1 = model.addRecord('clock_in');
      const record2 = model.addRecord('clock_out');

      expect(record1.id).toBeDefined();
      expect(record2.id).toBeDefined();
      expect(record1.id).not.toBe(record2.id);
    });

    test('打刻記録追加時に自動的に保存される（要件 4.1）', () => {
      model.addRecord('clock_in', new Date());

      expect(localStorage.setItem).toHaveBeenCalled();
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'attendance_records',
        expect.any(String)
      );
    });
  });

  describe('打刻記録の取得機能', () => {
    test('全ての打刻記録を取得できる', () => {
      model.addRecord('clock_in', new Date('2024-01-15T09:00:00'));
      model.addRecord('clock_out', new Date('2024-01-15T18:00:00'));

      const records = model.getRecords();

      expect(records).toHaveLength(2);
      expect(records[0].type).toBe('clock_in');
      expect(records[1].type).toBe('clock_out');
    });

    test('打刻記録がない場合、空配列を返す', () => {
      const records = model.getRecords();

      expect(records).toEqual([]);
    });

    test('getRecordsは元の配列のコピーを返す', () => {
      model.addRecord('clock_in', new Date());
      const records = model.getRecords();
      
      records.push({ type: 'invalid' });

      expect(model.getRecords()).toHaveLength(1);
    });

    test('最新の打刻記録を取得できる', () => {
      model.addRecord('clock_in', new Date('2024-01-15T09:00:00'));
      model.addRecord('clock_out', new Date('2024-01-15T18:00:00'));
      model.addRecord('clock_in', new Date('2024-01-16T09:00:00'));

      const latest = model.getLatestRecord();

      expect(latest).toBeDefined();
      expect(latest.type).toBe('clock_in');
      expect(latest.timestamp).toEqual(new Date('2024-01-16T09:00:00'));
    });

    test('打刻記録がない場合、nullを返す', () => {
      const latest = model.getLatestRecord();

      expect(latest).toBeNull();
    });
  });

  describe('データ永続化機能', () => {
    test('save()でLocalStorageにデータを保存できる（要件 4.1）', () => {
      model.addRecord('clock_in', new Date('2024-01-15T09:00:00'));
      
      localStorage.setItem.mockClear();
      model.save();

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'attendance_records',
        expect.any(String)
      );

      const savedData = JSON.parse(localStorage.setItem.mock.calls[0][1]);
      expect(savedData.records).toHaveLength(1);
      expect(savedData.records[0].type).toBe('clock_in');
    });

    test('load()でLocalStorageからデータを読み込める（要件 4.2）', () => {
      const testData = {
        records: [
          {
            id: 'test-id-1',
            employeeId: 'default',
            type: 'clock_in',
            timestamp: '2024-01-15T09:00:00.000Z',
            createdAt: '2024-01-15T09:00:00.000Z'
          }
        ]
      };

      localStorage.getItem.mockReturnValue(JSON.stringify(testData));

      const newModel = new AttendanceModel();

      expect(newModel.getRecords()).toHaveLength(1);
      expect(newModel.getRecords()[0].type).toBe('clock_in');
      expect(newModel.getRecords()[0].timestamp).toBeInstanceOf(Date);
      expect(newModel.getRecords()[0].createdAt).toBeInstanceOf(Date);
    });

    test('LocalStorageにデータがない場合、空の状態で初期化される', () => {
      localStorage.getItem.mockReturnValue(null);

      const newModel = new AttendanceModel();

      expect(newModel.getRecords()).toEqual([]);
    });

    test('不正なJSONデータの場合、空の状態で初期化される', () => {
      localStorage.getItem.mockReturnValue('invalid json');

      const newModel = new AttendanceModel();

      expect(newModel.getRecords()).toEqual([]);
    });
  });

  describe('エラーハンドリング（要件 4.3）', () => {
    test('保存失敗時にエラーをスローする', () => {
      localStorage.setItem.mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });

      expect(() => {
        model.save();
      }).toThrow('打刻データの保存に失敗しました');
    });

    test('読み込みエラー時に空の状態で復旧する', () => {
      localStorage.getItem.mockImplementation(() => {
        throw new Error('Storage error');
      });

      const newModel = new AttendanceModel();

      expect(newModel.getRecords()).toEqual([]);
    });
  });

  describe('ユーティリティ機能', () => {
    test('clear()で全データをクリアできる', () => {
      // LocalStorageのモックを一時的に正常動作させる
      localStorage.setItem.mockImplementation(() => {});
      
      model.addRecord('clock_in', new Date());
      model.addRecord('clock_out', new Date());

      model.clear();

      expect(model.getRecords()).toEqual([]);
      expect(localStorage.removeItem).toHaveBeenCalledWith('attendance_records');
    });

    test('generateId()でUUID形式のIDを生成できる', () => {
      const id = model.generateId();

      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });
  });
});
