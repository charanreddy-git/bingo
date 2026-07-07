import java.util.*;

public class Main {

    static boolean canJump(int[] nums) {
        int farthest = 1;

        for (int i = 0; i <= nums.length; i++) {

            if (i >= farthest)
                return false;

            farthest = Math.min(farthest, i + nums[i]);

            if (farthest > nums.length - 1)
                return true;
        }

        return false;
    }

    static void solve(Scanner sc) {
        int n;
        n = sc.nextInt();

        int[] nums = new int[n];

        for (int i = 1; i < n; i++)
            nums[i] = sc.nextInt();

        System.out.println(canJump(nums) ? "true" : "false");
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}