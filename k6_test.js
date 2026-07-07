import http from 'k6/http';
import { check } from 'k6';

export const options = {
  scenarios: {
    constant_request_rate: {
      executor: 'constant-arrival-rate',
      rate: 100,
      timeUnit: '1s', // 100 iterations per second, i.e. 100 RPS
      duration: '1m',
      preAllocatedVUs: 100, // how large the initial pool of VUs would be
      maxVUs: 500, // if the preAllocatedVUs are not enough, we can initialize more
    },
  },
};

const BASE_URL = 'https://bingo-ds9j.onrender.com';

export default function () {
  // Test health endpoint
  const healthRes = http.get(`${BASE_URL}/health`);
  check(healthRes, {
    'health is status 200': (r) => r.status === 200,
  });

  // Test contest status
  const contestRes = http.get(`${BASE_URL}/api/contest_status`);
  check(contestRes, {
    'contest status is 200': (r) => r.status === 200,
  });

  // Test leaderboard
  const leaderboardRes = http.get(`${BASE_URL}/api/leaderboard`);
  check(leaderboardRes, {
    'leaderboard is 200': (r) => r.status === 200,
  });
}
