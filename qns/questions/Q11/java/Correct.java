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
            while ((c = read()) <= ' ') {}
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

    static void solve(FastScanner fs) throws Exception {
        int n = fs.nextInt();
        int q = fs.nextInt();
        long k = fs.nextLong();

        int[] prefix = new int[n + 1];

        for (int i = 1; i <= n; i++) {
            long val = fs.nextLong();
            prefix[i] = prefix[i - 1] + (val > k ? 1 : 0);
        }

        StringBuilder sb = new StringBuilder();

        while (q-- > 0) {
            int l = fs.nextInt();
            int r = fs.nextInt();

            sb.append(prefix[r] - prefix[l - 1]).append('\n');
        }

        System.out.print(sb);
    }

    public static void main(String[] args) throws Exception {
        FastScanner fs = new FastScanner(System.in);

        int t = fs.nextInt();
        while (t-- > 0) {
            solve(fs);
        }
    }
}