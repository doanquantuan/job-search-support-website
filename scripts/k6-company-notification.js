/* global __ENV */
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: Number(__ENV.K6_VUS || 50),
  duration: __ENV.K6_DURATION || '2m',
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'http://127.0.0.1:55000/api/v1';
const USER_TOKEN = __ENV.K6_USER_TOKEN || '';

export default function () {
  const searchRes = http.get(`${BASE_URL}/companies?search=cong%20nghe&page=1&limit=6`);
  check(searchRes, {
    'company search 200': (r) => r.status === 200,
  });

  const suggestRes = http.get(`${BASE_URL}/companies/suggest?q=fpt&limit=5`);
  check(suggestRes, {
    'company suggest 200': (r) => r.status === 200,
  });

  if (USER_TOKEN) {
    const notifRes = http.get(`${BASE_URL}/notifications?page=1&limit=10`, {
      headers: { Authorization: `Bearer ${USER_TOKEN}` },
    });
    check(notifRes, {
      'notifications list 200': (r) => r.status === 200,
    });
  }

  sleep(0.5);
}
