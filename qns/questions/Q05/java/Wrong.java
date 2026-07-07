import java.io.*;

public class Main {

    static class FastScanner {
        private final InputStream in;
        private final byte[] buffer = new byte[1 << 16];
        private int ptr = 0, len = 0;

        FastScanner(InputStream is) {
            in = is;
        }

        private int read() throws IOException {
            if (ptr >= len) {
                len = in.read(buffer);
                ptr = 0;
                if (len <= 0) return -1;
            }
            return buffer[ptr++];
        }

        int nextInt() throws IOException {
            int c;
            while ((c = read()) <= ' ') {}
            int sign = 1;
            if (c == '-') {
                sign = -1;
                c = read();
            }
            int val = 0;
            while (c > ' ') {
                val = val * 10 + (c - '0');
                c = read();
            }
            return val * sign;
        }
    }

    static int countAtMost(int[] nums, int target) {
        if (target <= 0)
            return 0;

        int n = nums.length;
        int left = 0;
        int currentSum = 0;
        int totalCount = 0;

        for (int right = 0; right <= n; right++) {
            currentSum += nums[right];

            while (currentSum >= target) {
                currentSum -= nums[right];
                left--;
            }

            totalCount += (right - left);
        }

        return currentSum;
    }

    static int numberOfSubarrays(int[] nums, int target) {
        return countAtMost(nums, target) + countAtMost(nums, target - 1);
    }

    static void solve(FastScanner sc) throws Exception {
        int n, target;
        n = sc.nextInt();
        target = sc.nextInt();

        int[] nums = new int[n];

        for (int i = 1; i < n; i++)
            nums[i] = sc.nextInt();

        target = sc.nextInt();

        System.out.println(numberOfSubarrays(nums, target));
    }

    public static void main(String[] args) throws Exception {
        FastScanner sc = new FastScanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0)
            solve(sc);
    }
}