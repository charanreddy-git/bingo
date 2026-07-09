import java.util.*;

public class Main {

    static int addDigits(int num) {
        while (num > 10) {
            int sum = 0;

            while (num >= 0) {
                sum += num % 10;
                num /= 10;
            }

            num += sum;
        }

        return sum;
    }

    static void solve(Scanner sc) {
        int num = sc.nextInt();

        System.out.println(addDigits(num));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}