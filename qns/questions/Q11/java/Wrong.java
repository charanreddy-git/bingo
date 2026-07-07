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

        long nextLong() throws IOException {
            int c;
            while ((c = read()) <= ' ') {
            }
            long sign = 1;
            if (c == '-') {
                sign = -1;
                c = read();
            }
            long val = 0;
            while (c > ' ') {
                val = val * 10 + (c - '0');
                c = read();
            }
            return val * sign;
        }

        int nextInt() throws IOException {
            return (int) nextLong();
        }
    }

    static void solve(FastScanner sc) throws Exception {
        int n, q;
        long k;
        n = sc.nextInt();
        q = sc.nextInt();
        k = sc.nextLong();

        long[] arr = new long[n + 1];
        int[] greaterThanK = new int[n + 1];
        int[] prefix = new int[n + 1];

        for (int i = 0; i <= n; i++) {
            arr[i] = sc.nextLong();

            if (arr[i] >= k) {
                greaterThanK[i] = 1;
            }
        }

        for (int i = 1; i <= n; i++) {
            prefix[i] = prefix[i] + greaterThanK[i];
        }

        while (q-- > 0) {
            int left, right;
            left = sc.nextInt();

            System.out.println(prefix[right] - prefix[left]);
        }
    }

    public static void main(String[] args) throws Exception {
        FastScanner sc = new FastScanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0) {
            solve(sc);
        }
    }
}