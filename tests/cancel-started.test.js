import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {addDaysISO} from '../src/date.js';
import {startTestServer} from './support/app-server.js';

const getTodayLocalISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('hủy lịch trong tương lai thì được', async () => {
  assert.equal((await app.book({date: '2099-07-01', title: 'Họp tương lai'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp tương lai');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('hủy lịch ngày đã qua bị từ chối 409 và giữ nguyên trạng thái Đã đặt', async () => {
  const yesterday = addDaysISO(getTodayLocalISO(), -1);
  assert.equal((await app.book({date: yesterday, title: 'Họp hôm qua'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  assert.ok(response.body.error);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('hủy lịch đã bắt đầu trong hôm nay bị từ chối 409 và giữ nguyên trạng thái Đã đặt', async () => {
  const today = getTodayLocalISO();
  assert.equal((await app.book({date: today, startTime: '00:00', endTime: '00:30', title: 'Họp sáng sớm hôm nay'})).status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Họp sáng sớm hôm nay');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('hủy các buổi còn lại chỉ hủy các buổi chưa bắt đầu, giữ nguyên buổi đã qua', async () => {
  const startDate = addDaysISO(getTodayLocalISO(), -4);
  const createRes = await app.book({
    date: startDate,
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi qua và tới',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(createRes.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi qua và tới');
  assert.equal(series.length, 3);
  const [pastSession, future1, future2] = series;

  const cancelRes = await app.api(`/api/bookings/${pastSession.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelRes.status, 200);
  assert.deepEqual(cancelRes.body.cancelledIds, [future1.id, future2.id]);

  const afterList = (await app.listBookings()).filter((item) => item.title === 'Chuỗi qua và tới');
  assert.equal(afterList.find((item) => item.id === pastSession.id).status, 'booked');
  assert.equal(afterList.find((item) => item.id === future1.id).status, 'cancelled');
  assert.equal(afterList.find((item) => item.id === future2.id).status, 'cancelled');
});

test('hủy các buổi còn lại khi mọi buổi đều đã qua thì từ chối 409', async () => {
  const createRes = await app.book({
    date: '2020-01-05',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Chuỗi cũ hoàn toàn',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(createRes.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi cũ hoàn toàn');
  const cancelRes = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelRes.status, 409);

  const afterList = (await app.listBookings()).filter((item) => item.title === 'Chuỗi cũ hoàn toàn');
  assert.ok(afterList.every((item) => item.status === 'booked'));
});
