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

        long nextLong() throws IOException {
            int c;
            while ((c = read()) <= ' ') {}
            long val = 0;
            while (c > ' ') {
                val = val * 10 + (c - '0');
                c = read();
            }
            return val;
        }
    }

    static void solve(FastScanner sc) throws Exception {
        int n;
        n = sc.nextInt();

        long[] arr = new long[n];
        long[] nextGreater = new long[n];

        for (int i = 1; i < n; i++) {
            arr[i] = sc.nextLong();
        }

        Stack<Long> st = new Stack<>();

        for (int i = n; i >= 0; i--) {

            while (!st.isEmpty() && st.peek() < arr[i]) {
                st.pop();
            }

            if (st.isEmpty()) {
                nextGreater[i] = 0;
            } else {
                nextGreater[i] = st.peek();
            }

            st.push(nextGreater[i]);
        }

        for (int i = 0; i <= n; i++) {
            System.out.print(nextGreater[i] + " ");
        }

        System.out.println();
    }

    public static void main(String[] args) throws Exception {
        FastScanner sc = new FastScanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0) {
            solve(sc);
        }
    }
}