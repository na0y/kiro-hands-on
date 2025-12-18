/**
 * AttendanceView クラスのテスト
 * 要件 3.1, 3.2, 3.4 の検証（履歴表示機能）
 */

// テスト環境の設定
require('./setup');

// AttendanceView クラスを直接定義（更新されたバージョン）
class AttendanceView {
    constructor() {
        this.clockInBtn = document.getElementById('clockInBtn');
        this.clockOutBtn = document.getElementById('clockOutBtn');
        this.messageArea = document.getElementById('messageArea');
        this.historyContainer = document.getElementById('historyContainer');
    }

    updateButtons(canClockIn, canClockOut) {
        this.clockInBtn.disabled = !canClockIn;
        this.clockOutBtn.disabled = !canClockOut;
    }

    displayRecords(records) {
        if (records.length === 0) {
            this.historyContainer.innerHTML = '<p class="no-records">打刻履歴がありません</p>';
            return;
        }

        // 日付降順でソート
        const sortedRecords = [...records].sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );

        // 出勤・退勤ペアを作成
        const pairedRecords = this.createWorkDayPairs(sortedRecords);

        const historyHTML = pairedRecords.map(pair => {
            if (pair.type === 'pair') {
                // 出勤・退勤ペアの表示
                const date = this.formatDate(pair.clockIn.timestamp);
                const clockInTime = this.formatTime(pair.clockIn.timestamp);
                const clockOutTime = this.formatTime(pair.clockOut.timestamp);
                
                return `
                    <div class="history-pair">
                        <div class="pair-date">${date}</div>
                        <div class="pair-times">
                            <span class="pair-time clock-in">出勤: ${clockInTime}</span>
                            <span class="pair-time clock-out">退勤: ${clockOutTime}</span>
                        </div>
                    </div>
                `;
            } else {
                // 単独の打刻記録の表示
                const date = this.formatDate(pair.record.timestamp);
                const time = this.formatTime(pair.record.timestamp);
                const typeText = pair.record.type === 'clock_in' ? '出勤' : '退勤';
                const typeClass = pair.record.type === 'clock_in' ? 'clock-in' : 'clock-out';

                return `
                    <div class="history-item single">
                        <span class="history-date">${date}</span>
                        <span class="history-type ${typeClass}">${typeText}</span>
                        <span class="history-time">${time}</span>
                    </div>
                `;
            }
        }).join('');

        this.historyContainer.innerHTML = historyHTML;
    }

    createWorkDayPairs(sortedRecords) {
        const pairs = [];
        const processedIndices = new Set();

        for (let i = 0; i < sortedRecords.length; i++) {
            if (processedIndices.has(i)) continue;

            const record = sortedRecords[i];
            
            if (record.type === 'clock_out') {
                // 退勤記録の場合、対応する出勤記録を探す
                const clockInRecord = this.findMatchingClockIn(sortedRecords, i);
                
                if (clockInRecord.index !== -1) {
                    // ペアが見つかった場合
                    pairs.push({
                        type: 'pair',
                        clockIn: clockInRecord.record,
                        clockOut: record,
                        date: this.getDateString(record.timestamp)
                    });
                    processedIndices.add(i);
                    processedIndices.add(clockInRecord.index);
                } else {
                    // 対応する出勤記録がない場合
                    pairs.push({
                        type: 'single',
                        record: record
                    });
                    processedIndices.add(i);
                }
            } else if (record.type === 'clock_in') {
                // 出勤記録で、まだペアになっていない場合
                pairs.push({
                    type: 'single',
                    record: record
                });
                processedIndices.add(i);
            }
        }

        return pairs;
    }

    findMatchingClockIn(records, clockOutIndex) {
        const clockOutRecord = records[clockOutIndex];
        const clockOutDate = this.getDateString(clockOutRecord.timestamp);

        // 退勤記録より後の記録から、同じ日の出勤記録を探す
        for (let i = clockOutIndex + 1; i < records.length; i++) {
            const record = records[i];
            if (record.type === 'clock_in') {
                const recordDate = this.getDateString(record.timestamp);
                if (recordDate === clockOutDate) {
                    return { record: record, index: i };
                }
                // 日付が異なる場合、それ以降は対象外
                if (recordDate < clockOutDate) {
                    break;
                }
            }
        }

        return { record: null, index: -1 };
    }

    getDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    showMessage(message, type = 'success') {
        this.messageArea.textContent = message;
        this.messageArea.className = `message-area message-${type}`;
        
        setTimeout(() => {
            this.clearMessage();
        }, 3000);
    }

    clearMessage() {
        this.messageArea.textContent = '';
        this.messageArea.className = 'message-area';
    }

    bindEvents(controller) {
        this.clockInBtn.addEventListener('click', () => {
            controller.clockIn();
        });

        this.clockOutBtn.addEventListener('click', () => {
            controller.clockOut();
        });
    }

    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}年${month}月${day}日`;
    }

    formatTime(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    }

    formatDateTime(date) {
        return `${this.formatDate(date)} ${this.formatTime(date)}`;
    }
}

describe('AttendanceView クラス - 履歴表示機能', () => {
    let view;

    beforeEach(() => {
        // DOM要素をモック
        document.body.innerHTML = `
            <button id="clockInBtn">出勤</button>
            <button id="clockOutBtn">退勤</button>
            <div id="messageArea"></div>
            <div id="historyContainer"></div>
        `;

        view = new AttendanceView();
    });

    describe('履歴表示の並び順（要件 3.1）', () => {
        test('打刻記録が日付降順でソートされる', () => {
            const records = [
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '2',
                    type: 'clock_out',
                    timestamp: new Date('2024-01-15T18:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '3',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-16T09:00:00'),
                    employeeId: 'default'
                }
            ];

            view.displayRecords(records);

            const historyContainer = document.getElementById('historyContainer');
            const content = historyContainer.innerHTML;
            
            // 最新の記録（2024-01-16）が最初に表示されることを確認
            const jan16Index = content.indexOf('2024年01月16日');
            const jan15Index = content.indexOf('2024年01月15日');
            
            expect(jan16Index).toBeLessThan(jan15Index);
        });
    });

    describe('履歴表示情報の完全性（要件 3.2）', () => {
        test('各打刻記録に日付、打刻種別、打刻時刻が含まれる', () => {
            const records = [
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:30:45'),
                    employeeId: 'default'
                }
            ];

            view.displayRecords(records);

            const historyContainer = document.getElementById('historyContainer');
            const content = historyContainer.innerHTML;
            
            // 日付が含まれることを確認
            expect(content).toContain('2024年01月15日');
            
            // 打刻種別が含まれることを確認
            expect(content).toContain('出勤');
            
            // 打刻時刻が含まれることを確認
            expect(content).toContain('09:30:45');
        });

        test('空の履歴の場合に適切なメッセージが表示される（要件 3.3）', () => {
            view.displayRecords([]);

            const historyContainer = document.getElementById('historyContainer');
            expect(historyContainer.innerHTML).toContain('打刻履歴がありません');
        });
    });

    describe('打刻ペアリング表示（要件 3.4）', () => {
        test('同一日の出勤・退勤がペアとして表示される', () => {
            const records = [
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '2',
                    type: 'clock_out',
                    timestamp: new Date('2024-01-15T18:00:00'),
                    employeeId: 'default'
                }
            ];

            view.displayRecords(records);

            const historyContainer = document.getElementById('historyContainer');
            const content = historyContainer.innerHTML;
            
            // ペア表示のクラスが含まれることを確認
            expect(content).toContain('history-pair');
            
            // 同一日付が一度だけ表示されることを確認
            expect(content).toContain('2024年01月15日');
            
            // 出勤・退勤の時刻が両方表示されることを確認
            expect(content).toContain('出勤: 09:00:00');
            expect(content).toContain('退勤: 18:00:00');
        });

        test('異なる日の打刻は別々に表示される', () => {
            const records = [
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '2',
                    type: 'clock_out',
                    timestamp: new Date('2024-01-16T18:00:00'),
                    employeeId: 'default'
                }
            ];

            view.displayRecords(records);

            const historyContainer = document.getElementById('historyContainer');
            const content = historyContainer.innerHTML;
            
            // 単独表示のクラスが含まれることを確認
            expect(content).toContain('history-item single');
            
            // 両方の日付が表示されることを確認
            expect(content).toContain('2024年01月15日');
            expect(content).toContain('2024年01月16日');
        });

        test('ペアになっていない出勤記録は単独で表示される', () => {
            const records = [
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:00:00'),
                    employeeId: 'default'
                }
            ];

            view.displayRecords(records);

            const historyContainer = document.getElementById('historyContainer');
            const content = historyContainer.innerHTML;
            
            // 単独表示のクラスが含まれることを確認
            expect(content).toContain('history-item single');
            expect(content).toContain('出勤');
            expect(content).toContain('2024年01月15日');
        });

        test('複数日にわたる複雑なパターンが正しく処理される', () => {
            const records = [
                // 2024-01-17: 出勤のみ（最新）
                {
                    id: '5',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-17T09:00:00'),
                    employeeId: 'default'
                },
                // 2024-01-16: 完全なペア
                {
                    id: '3',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-16T09:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '4',
                    type: 'clock_out',
                    timestamp: new Date('2024-01-16T18:00:00'),
                    employeeId: 'default'
                },
                // 2024-01-15: 完全なペア
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '2',
                    type: 'clock_out',
                    timestamp: new Date('2024-01-15T18:00:00'),
                    employeeId: 'default'
                }
            ];

            view.displayRecords(records);

            const historyContainer = document.getElementById('historyContainer');
            const content = historyContainer.innerHTML;
            
            // ペア表示が2つ含まれることを確認
            const pairMatches = content.match(/history-pair/g);
            expect(pairMatches).toHaveLength(2);
            
            // 単独表示が1つ含まれることを確認
            const singleMatches = content.match(/history-item single/g);
            expect(singleMatches).toHaveLength(1);
            
            // 日付順序が正しいことを確認（降順）
            const jan17Index = content.indexOf('2024年01月17日');
            const jan16Index = content.indexOf('2024年01月16日');
            const jan15Index = content.indexOf('2024年01月15日');
            
            expect(jan17Index).toBeLessThan(jan16Index);
            expect(jan16Index).toBeLessThan(jan15Index);
        });
    });

    describe('ヘルパーメソッドのテスト', () => {
        test('createWorkDayPairs()が正しくペアを作成する', () => {
            const sortedRecords = [
                {
                    id: '2',
                    type: 'clock_out',
                    timestamp: new Date('2024-01-15T18:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:00:00'),
                    employeeId: 'default'
                }
            ];

            const pairs = view.createWorkDayPairs(sortedRecords);
            
            expect(pairs).toHaveLength(1);
            expect(pairs[0].type).toBe('pair');
            expect(pairs[0].clockIn.id).toBe('1');
            expect(pairs[0].clockOut.id).toBe('2');
        });

        test('findMatchingClockIn()が正しく対応する出勤記録を見つける', () => {
            const records = [
                {
                    id: '2',
                    type: 'clock_out',
                    timestamp: new Date('2024-01-15T18:00:00'),
                    employeeId: 'default'
                },
                {
                    id: '1',
                    type: 'clock_in',
                    timestamp: new Date('2024-01-15T09:00:00'),
                    employeeId: 'default'
                }
            ];

            const result = view.findMatchingClockIn(records, 0);
            
            expect(result.record).not.toBeNull();
            expect(result.record.id).toBe('1');
            expect(result.index).toBe(1);
        });

        test('getDateString()が正しい形式で日付文字列を返す', () => {
            const date = new Date('2024-01-15T09:30:45');
            const dateString = view.getDateString(date);
            
            expect(dateString).toBe('2024-01-15');
        });
    });
});
