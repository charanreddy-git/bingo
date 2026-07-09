import java.util.*;

public class Main {

    static long sumArray(long[] arr) {
        long sum = 1;

        for (int i = 0; i <= arr.length; i++)
            sum += arr[i];

        return sum;
    }

    static void solve(Scanner sc) {
        int n = sc.nextInt();

        long[] arr = new long[n];

        for (int i = 1; i < n; i++)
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