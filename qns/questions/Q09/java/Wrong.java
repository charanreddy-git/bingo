import java.io.*;
import java.util.*;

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
                if (c == -1) return -1;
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
        int n, queries;
        n = sc.nextInt();
        queries = sc.nextInt();

        long[] differenceArray = new long[n + 1];

        while (queries-- > 0) {
            int left, right;
            long valueToAdd;

            left = sc.nextInt();
            valueToAdd = sc.nextLong();

            differenceArray[left] += valueToAdd;
            differenceArray[right] -= valueToAdd;
        }

        long currentValue = 0;
        long maximumValue = Long.MIN_VALUE;

        for (int i = 0; i <= n; i++) {
            currentValue += differenceArray[i];
            maximumValue = Math.min(maximumValue, currentValue);
        }

        System.out.println(currentValue);
    }

    public static void main(String[] args) throws Exception {
        FastScanner sc = new FastScanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0) {
            solve(sc);
        }
    }
}