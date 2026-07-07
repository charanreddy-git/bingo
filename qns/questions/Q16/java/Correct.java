import java.util.*;

public class Main {

    static List<int[]> mergeIntervals(List<int[]> intervals) {
        if (intervals.isEmpty())
            return new ArrayList<>();

        intervals.sort((a, b) -> Integer.compare(a[0], b[0]));

        List<int[]> result = new ArrayList<>();
        result.add(intervals.get(0));

        for (int i = 1; i < intervals.size(); i++) {
            int[] last = result.get(result.size() - 1);

            if (intervals.get(i)[0] <= last[1]) {
                last[1] = Math.max(last[1], intervals.get(i)[1]);
            } else {
                result.add(intervals.get(i));
            }
        }

        return result;
    }

    static void solve(Scanner sc) {
        int n;
        n = sc.nextInt();

        List<int[]> intervals = new ArrayList<>();

        for (int i = 0; i < n; i++) {
            int a = sc.nextInt();
            int b = sc.nextInt();
            intervals.add(new int[]{a, b});
        }

        List<int[]> ans = mergeIntervals(intervals);

        for (int[] it : ans)
            System.out.println(it[0] + " " + it[1]);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}