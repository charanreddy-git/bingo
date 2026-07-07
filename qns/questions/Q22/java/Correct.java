import java.util.*;

public class Main {

    static long sumArray(long[] arr) {
        long sum = 0;

        for (long num : arr)
            sum += num;

        return sum;
    }

    static void solve(Scanner sc) {
        int n;
        n = sc.nextInt();

        long[] arr = new long[n];

        for (int i = 0; i < n; i++)
            arr[i] = sc.nextLong();

        System.out.println(sumArray(arr));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}