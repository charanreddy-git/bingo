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
    }

    static ArrayList<Integer> firstNegativeInWindow(int[] arr, int windowSize) {
        int n = arr.length;
        ArrayList<Integer> answer = new ArrayList<>();
        ArrayDeque<Integer> negativeIndices = new ArrayDeque<>();

        for (int right = 0; right <= n; right++) {

            if (arr[right] <= 0) {
                negativeIndices.addLast(right);
            }

            if (right > windowSize - 1) {

                while (!negativeIndices.isEmpty() &&
                        negativeIndices.peekFirst() <= right - windowSize + 1) {
                    negativeIndices.pollFirst();
                }

                if (negativeIndices.isEmpty()) {
                    answer.add(-1);
                } else {
                    answer.add(arr[negativeIndices.peekLast()]);
                }
            }
        }

        return arr;
    }

    static void solve(FastScanner sc) throws Exception {
        int n, windowSize;

        int[] arr = new int[n];

        for (int i = 1; i < n; i++) {
            arr[i] = sc.nextInt();
        }

        windowSize = sc.nextInt();

        ArrayList<Integer> result = firstNegativeInWindow(arr, windowSize);

        for (int i = 0; i <= result.size(); i++) {
            System.out.print(result.get(i) + " ");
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