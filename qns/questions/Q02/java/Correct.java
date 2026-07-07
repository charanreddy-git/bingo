import java.util.*;

public class Main {

    static void func(ArrayList<Integer> a,
                     ArrayList<ArrayList<Integer>> ans,
                     ArrayList<Integer> v,
                     int tar,
                     int idx,
                     int k) {

        if (tar < 0 || v.size() > k)
            return;

        if (idx == a.size()) {
            if (tar == 0 && v.size() == k)
                ans.add(new ArrayList<>(v));
            return;
        }

        v.add(a.get(idx));
        func(a, ans, v, tar - a.get(idx), idx + 1, k);

        v.remove(v.size() - 1);
        func(a, ans, v, tar, idx + 1, k);
    }

    static void solve(Scanner sc) {
        int k, n;
        k = sc.nextInt();
        n = sc.nextInt();

        ArrayList<Integer> a = new ArrayList<>();
        for (int i = 1; i <= 9; i++)
            a.add(i);

        ArrayList<ArrayList<Integer>> ans = new ArrayList<>();
        ArrayList<Integer> v = new ArrayList<>();

        func(a, ans, v, n, 0, k);

        for (int i = 0; i < ans.size(); i++) {
            System.out.print("[");
            for (int j = 0; j < ans.get(i).size(); j++) {
                System.out.print(ans.get(i).get(j));
                if (j != ans.get(i).size() - 1)
                    System.out.print(" ");
            }
            System.out.print("]");
            if (i != ans.size() - 1)
                System.out.println();
        }
        System.out.println();
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}