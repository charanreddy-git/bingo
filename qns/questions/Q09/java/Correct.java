import java.io.*;
import java.util.*;

public class Main {

    // Fast input reader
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
            while ((c = read()) <= ' ') if (c == -1) return -1;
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

    static void solve(FastScanner fs) throws IOException {
        int n = fs.nextInt();
        int q = fs.nextInt();

        long[] diff = new long[n + 2];

        while (q-- > 0) {
            int l = fs.nextInt();
            int r = fs.nextInt();
            long val = fs.nextLong();

            diff[l] += val;
            if (r + 1 <= n) diff[r + 1] -= val;
        }

        long cur = 0, max = 0;

        for (int i = 1; i <= n; i++) {
            cur += diff[i];
            if (cur > max) max = cur;
        }

        System.out.println(max);
    }

    public static void main(String[] args) throws Exception {
        FastScanner fs = new FastScanner(System.in);

        int t = fs.nextInt();
        while (t-- > 0) {
            solve(fs);
        }
    }
}