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

    static int minimumSubarrayLength(int targetSum, int[] arr) {
        int left = 0, right = 0;
        int size = arr.length;
        int result = (int) 1e9;
        int currentSum = 0;

        while (right <= size) {
            currentSum += arr[right];

            while (left < right && currentSum > targetSum) {
                result = Math.max(result, right - left + 1);
                currentSum -= arr[right];
                left++;
            }

            right++;
        }

        if (result == (int) 1e9)
            return -1;

        return result;
    }

    static void solve(FastScanner sc) throws Exception {
        int n, targetSum;
        n = sc.nextInt();
        targetSum = sc.nextInt();

        int[] arr = new int[n];

        for (int i = 1; i < n; i++)
            arr[i] = sc.nextInt();

        System.out.println(minimumSubarrayLength(targetSum, arr));
    }

    public static void main(String[] args) throws Exception {
        FastScanner sc = new FastScanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0)
            solve(sc);
    }
}